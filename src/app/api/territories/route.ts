import { createHash } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { populationReference } from "@/data/population";
import { medellinBounds, type TerritoryCollection } from "@/config/map";
import { publicCacheControl } from "@/lib/http-cache";

type TerritoryFeature = TerritoryCollection["features"][number];
type BoundaryRow = Omit<TerritoryFeature["properties"], "updatedAt"> & Pick<TerritoryFeature, "geometry"> & { updatedAt: Date | null };
let pool: Pool | undefined;
let pendingRead: ReturnType<typeof readTerritorySnapshot> | undefined;
let referenceJson: string | undefined;
let referenceEtag: string | undefined;
const featureKey = ({ properties }: TerritoryFeature) => properties.kind + ":" + properties.code;
const referenceKeys = populationReference.features.map(featureKey);

function getReferenceJson() {
  return referenceJson ??= JSON.stringify(populationReference);
}

function hashTag(body: string) {
  return '"' + createHash("sha256").update(body).digest("hex") + '"';
}

function conditionalJsonResponse(body: string, tag: string, request: Request, staleWhileRevalidate = 86_400) {
  const validators = request.headers.get("if-none-match");
  const matches = validators?.trim() === "*" ||
    validators?.split(",").some((value) => value.trim().replace(/^W\//, "") === tag);
  const headers = {
    "Content-Type": "application/json",
    "Cache-Control": publicCacheControl(300, 86_400, staleWhileRevalidate),
    ETag: "W/" + tag,
  };
  return matches
    ? new Response(null, { status: 304, headers })
    : new Response(body, { headers });
}

function referenceSnapshot() {
  const body = getReferenceJson();
  referenceEtag ??= hashTag(body);
  return { body, tag: referenceEtag };
}

export async function GET(request: Request) {
  const connection = process.env.DATABASE_URL?.trim();
  if (!connection) {
    const { body, tag } = referenceSnapshot();
    return conditionalJsonResponse(body, tag, request, 0);
  }

  try {
    pendingRead ??= readTerritorySnapshot(connection).finally(() => { pendingRead = undefined; });
    const { body, tag } = await pendingRead;
    return conditionalJsonResponse(body, tag, request);
  } catch {
    return new Response(getReferenceJson(), {
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": publicCacheControl(15, 300, 300),
      },
    });
  }
}

async function readTerritorySnapshot(connection: string) {
  let client: PoolClient | undefined;
  let discard = false;
  try {
    if (!pool) {
      const { Pool } = await import("pg");
      pool ??= new Pool({
        connectionString: connection,
        max: 3,
        connectionTimeoutMillis: 3_000,
        query_timeout: 5_000,
      }).on("error", reportIdleError);
    }
    client = await pool.connect();
    // These fixed statements share one simple-query round trip. Keep the
    // parameterized spatial query separate so its bounds remain bound values.
    await client.query("BEGIN READ ONLY; SET LOCAL ROLE ciudad_reader; SET LOCAL statement_timeout = '4s'");
    const { west, south, east, north } = medellinBounds;
    const { rows } = await client.query<BoundaryRow>(
      `SELECT t.code, t.name, t.kind, s.name AS "sourceName", s.url AS "sourceUrl",
              s.license_url AS "licenseUrl", t.source_updated_at AS "updatedAt",
              public.ST_AsGeoJSON(public.ST_SimplifyPreserveTopology(t.geometry, 0.00008))::json AS geometry
       FROM ciudad.territories_in_bounds('05001', $1, $2, $3, $4) AS t
       JOIN ciudad.data_sources AS s ON s.key = t.source_key
       WHERE t.published AND s.license_url IS NOT NULL
         AND (t.kind || ':' || t.code) <> ALL($5::text[])
       ORDER BY t.kind, t.code`,
      [west, south, east, north, referenceKeys],
    );
    await client.query("COMMIT");
    if (!rows.length) return referenceSnapshot();
    const features = new Map(populationReference.features.map((feature) => [featureKey(feature), feature]));
    for (const { geometry, updatedAt, ...properties } of rows) {
      const key = properties.kind + ":" + properties.code;
      if (features.has(key)) continue;
      features.set(key, { type: "Feature", geometry, properties: { ...properties, updatedAt: updatedAt?.toISOString() ?? null } });
    }
    const result: TerritoryCollection = {
      type: "FeatureCollection",
      features: [...features.values()],
    };
    const body = JSON.stringify(result);
    return { body, tag: hashTag(body) };
  } catch (error) {
    discard = true;
    throw error;
  } finally {
    client?.release(discard);
  }
}

function reportIdleError() {
  console.error("Se cerró una conexión inactiva de cartografía.");
}

import { createHash } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { populationReference } from "@/data/population";
import { medellinBounds, type TerritoryCollection } from "@/config/map";
import { publicCacheControl } from "@/lib/http-cache";

type TerritoryFeature = TerritoryCollection["features"][number];
type BoundaryRow = Omit<TerritoryFeature["properties"], "updatedAt"> & Pick<TerritoryFeature, "geometry"> & { updatedAt: Date | null };
let pool: Pool | undefined;
let referenceJson: string | undefined;
let referenceEtag: string | undefined;
const featureKey = ({ properties }: TerritoryFeature) => properties.kind + ":" + properties.code;
const referenceKeys = populationReference.features.map(featureKey);

function referenceResponse(maxAge: number, sharedMaxAge: number, staleWhileRevalidate = 0) {
  referenceJson ??= JSON.stringify(populationReference);
  return new Response(referenceJson, {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": publicCacheControl(maxAge, sharedMaxAge, staleWhileRevalidate),
    },
  });
}

function conditionalJsonResponse(data: unknown, request: Request) {
  const body = JSON.stringify(data);
  const tag = '"' + createHash("sha256").update(body).digest("hex") + '"';
  const etag = "W/" + tag;
  const validators = request.headers.get("if-none-match");
  const matches = validators?.trim() === "*" ||
    validators?.split(",").some((value) => value.trim().replace(/^W\//, "") === tag);
  const headers = {
    "Content-Type": "application/json",
    "Cache-Control": publicCacheControl(300, 86_400, 86_400),
    ETag: etag,
  };
  return matches
    ? new Response(null, { status: 304, headers })
    : new Response(body, { headers });
}

export async function GET(request: Request) {
  const connection = process.env.DATABASE_URL?.trim();
  if (!connection) {
    referenceJson ??= JSON.stringify(populationReference);
    const tag = referenceEtag ??= '"' + createHash("sha256").update(referenceJson).digest("hex") + '"';
    const validators = request.headers.get("if-none-match");
    if (validators?.trim() === "*" || validators?.split(",").some((value) => value.trim().replace(/^W\//, "") === tag)) {
      return new Response(null, {
        status: 304,
        headers: { ETag: "W/" + tag, "Cache-Control": publicCacheControl(300, 86_400) },
      });
    }
    const response = referenceResponse(300, 86_400);
    response.headers.set("ETag", "W/" + tag);
    return response;
  }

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
         AND (t.kind || ':' || t.code) <> ALL($5::text[])`,
      [west, south, east, north, referenceKeys],
    );
    await client.query("COMMIT");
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
    return conditionalJsonResponse(result, request);
  } catch {
    discard = true;
    return referenceResponse(15, 300, 300);
  } finally {
    client?.release(discard);
  }
}

function reportIdleError() {
  console.error("Se cerró una conexión inactiva de cartografía.");
}

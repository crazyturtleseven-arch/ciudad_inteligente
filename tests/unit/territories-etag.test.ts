import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.doUnmock("pg");
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function routeWithDatabase(rows: unknown[] = []) {
  const client = {
    query: vi.fn<(query: string, parameters?: unknown[]) => Promise<{ rows: unknown[] }>>(
      async (query) => ({ rows: query.includes("territories_in_bounds") ? rows : [] }),
    ),
    release: vi.fn(),
  };
  vi.doMock("pg", () => ({
    Pool: class {
      on() {
        return this;
      }

      async connect() {
        return client;
      }
    },
  }));
  vi.stubEnv("DATABASE_URL", "postgres://reader:reader@localhost/test");
  vi.resetModules();

  const { GET } = await import("../../src/app/api/territories/route");
  return { GET, client };
}

it("revalida con ETag la referencia cuando la base de datos no agrega territorios", async () => {
  const { GET, client } = await routeWithDatabase();
  const first = await GET(new Request("http://localhost/api/territories"));
  const etag = first.headers.get("ETag");

  expect(first.status).toBe(200);
  if (!etag) throw new Error("La respuesta territorial no incluyó ETag.");
  expect(etag).toMatch(/^W\/"[a-f0-9]{64}"$/);
  expect((await first.json()).features).toHaveLength(21);

  const second = await GET(new Request("http://localhost/api/territories", {
    headers: { "If-None-Match": etag },
  }));

  expect(second.status).toBe(304);
  expect(second.headers.get("ETag")).toBe(etag);
  expect(second.headers.get("Cache-Control")).toBe(
    "public, max-age=300, s-maxage=86400, stale-while-revalidate=86400",
  );
  expect(await second.text()).toBe("");
  expect(client.query.mock.calls.map(([query]) => query)).toEqual([
    "BEGIN READ ONLY; SET LOCAL ROLE ciudad_reader; SET LOCAL statement_timeout = '4s'",
    expect.stringContaining("territories_in_bounds"),
    "COMMIT",
    "BEGIN READ ONLY; SET LOCAL ROLE ciudad_reader; SET LOCAL statement_timeout = '4s'",
    expect.stringContaining("territories_in_bounds"),
    "COMMIT",
  ]);
  expect(client.release.mock.calls).toEqual([[false], [false]]);
  const [spatialSql, spatialParameters] = client.query.mock.calls[1];
  expect(spatialSql).toContain("(t.kind || ':' || t.code) <> ALL($5::text[])");
  expect(spatialParameters?.[4]).toHaveLength(21);
  expect(spatialParameters?.[4]).toEqual(expect.arrayContaining(["comuna:01", "corregimiento:50"]));
  vi.stubEnv("DATABASE_URL", "");
  const local = await GET(new Request("http://localhost/api/territories", { headers: { "If-None-Match": etag } }));
  expect(local.status).toBe(304);
  expect(local.headers.get("ETag")).toBe(etag);
  expect(local.headers.get("Cache-Control")).toBe("public, max-age=300, s-maxage=86400");
  expect(client.query).toHaveBeenCalledTimes(6);
});

it("entrega las geometrías complementarias y revalida el JSON combinado", async () => {
  const geometry = { type: "MultiPolygon", coordinates: [[[[-75.6, 6.2], [-75.5, 6.2], [-75.5, 6.3], [-75.6, 6.2]]]] };
  const properties = {
    kind: "barrio",
    code: "fixture-01",
    name: "Barrio de prueba",
    sourceName: "Fuente de prueba",
    sourceUrl: "https://example.com",
    licenseUrl: "https://example.com/license",
    updatedAt: new Date("2026-12-01T00:00:00Z"),
  };
  const { GET } = await routeWithDatabase([{ ...properties, geometry }]);
  const endpoint = "http://localhost/api/territories";
  vi.stubEnv("DATABASE_URL", "");
  const local = await GET(new Request(endpoint));
  const localTag = local.headers.get("ETag") ?? "";
  expect(localTag).not.toBe("");

  vi.stubEnv("DATABASE_URL", "postgres://reader:reader@localhost/test");
  const combined = await GET(new Request(endpoint, { headers: { "If-None-Match": localTag } }));
  expect(combined.status).toBe(200);
  const combinedTag = combined.headers.get("ETag") ?? "";
  expect(combinedTag).toMatch(/^W\/"[a-f0-9]{64}"$/);
  expect(combinedTag).not.toBe(localTag);
  const reference = await local.json();
  expect(await combined.json()).toEqual({
    ...reference,
    features: [...reference.features, {
      type: "Feature",
      geometry,
      properties: { ...properties, updatedAt: properties.updatedAt.toISOString() },
    }],
  });
  const revalidated = await GET(new Request(endpoint, { headers: { "If-None-Match": combinedTag } }));
  expect(revalidated.status).toBe(304);
  expect(await revalidated.text()).toBe("");
});

it("comparte una lectura simultánea y vuelve a consultar después de terminar", async () => {
  const { GET, client } = await routeWithDatabase();
  const endpoint = "http://localhost/api/territories";
  const [first, conditional] = await Promise.all([
    GET(new Request(endpoint)),
    GET(new Request(endpoint, { headers: { "If-None-Match": "*" } })),
  ]);
  expect(first.status).toBe(200);
  expect(conditional.status).toBe(304);
  expect(conditional.headers.get("ETag")).toBe(first.headers.get("ETag"));
  expect(client.query).toHaveBeenCalledTimes(3);

  client.query.mockRejectedValueOnce(new Error("Conexión de prueba interrumpida"));
  const fallback = await GET(new Request(endpoint, { headers: { "If-None-Match": "*" } }));
  expect(fallback.status).toBe(200);
  expect(fallback.headers.get("Cache-Control")).toBe("public, max-age=15, s-maxage=300, stale-while-revalidate=300");
  const recovered = await GET(new Request(endpoint));
  expect(recovered.headers.get("ETag")).toBe(first.headers.get("ETag"));
  expect(client.query).toHaveBeenCalledTimes(7);
  expect(client.release.mock.calls).toEqual([[false], [true], [false]]);
});

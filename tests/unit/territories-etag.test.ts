import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.doUnmock("pg");
  vi.unstubAllEnvs();
  vi.resetModules();
});

it("revalida con ETag la respuesta territorial que incluye la base de datos", async () => {
  const queries: string[] = [];
  const client = {
    query: vi.fn<(query: string, parameters?: unknown[]) => Promise<{ rows: never[] }>>(async (query) => {
      queries.push(query);
      return { rows: [] };
    }),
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
  expect(queries).toEqual([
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

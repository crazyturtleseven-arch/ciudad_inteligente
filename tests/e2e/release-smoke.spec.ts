import { expect, test, type APIRequestContext, type APIResponse, type TestInfo } from "@playwright/test";
import { populationMetadata, sourceLicense, type TerritoryCollection } from "../../src/config/map";
import { additionalCities } from "../../src/config/cities";

test("la versión pública corresponde al commit esperado", { tag: "@release-smoke" }, async ({ page }, testInfo) => {
  const expected = process.env.SMOKE_EXPECTED_COMMIT?.trim().toLowerCase() ?? "";
  test.skip(!expected, "Define SMOKE_EXPECTED_COMMIT para comprobar la revisión publicada.");
  expect(expected).toMatch(/^[a-f0-9]{40}$/);
  const response = await page.goto("/");
  const observed = await page.evaluate(() => document.querySelector('meta[name="build-revision"]')?.getAttribute("content") ?? null);
  await testInfo.attach("revision-publicada.json", {
    body: JSON.stringify({ url: page.url(), status: response?.status(), expected, observed }, null, 2),
    contentType: "application/json",
  });
  expect(response?.ok(), "La portada debe responder con éxito.").toBe(true);
  expect(observed, observed === null ? "La portada no publicó el metadato build-revision." :
    "El commit publicado difiere del esperado.").toBe(expected);
});

function expectPublicCache(response: APIResponse, revalidates = false, soft = false) {
  const headers = response.headers();
  const directives = headers["cache-control"]?.split(",").map((directive) => directive.trim()) ?? [];
  const assert = soft ? expect.soft : expect;
  const route = new URL(response.url()).pathname;
  assert(directives, `${route} · Cache-Control`).toContain("max-age=300");
  // Vercel consumes shared-cache directives before returning the response.
  if (headers["x-vercel-id"]) return;
  assert(directives, `${route} · Cache-Control`).toContain("s-maxage=86400");
  if (revalidates) assert(directives, `${route} · Cache-Control`).toContain("stale-while-revalidate=86400");
}

async function checkPageCaches(request: APIRequestContext, paths: string[], testInfo: TestInfo) {
  const evidence: { path: string; status: number; cacheControl?: string; vercelCache?: string }[] = [];
  try {
    for (const path of paths) {
      const response = await request.get(path);
      const headers = response.headers();
      evidence.push({ path, status: response.status(), cacheControl: headers["cache-control"], vercelCache: headers["x-vercel-cache"] });
      expect.soft(response.ok(), `${path} · HTTP ${response.status()}`).toBe(true);
      if (response.ok()) expectPublicCache(response, true, true);
    }
  } finally {
    await testInfo.attach("cabeceras-de-cache.json", {
      body: JSON.stringify({
        baseUrl: testInfo.project.use.baseURL,
        expectedCommit: process.env.SMOKE_EXPECTED_COMMIT?.trim() ?? null,
        routes: evidence,
      }, null, 2),
      contentType: "application/json",
    });
  }
}

test("la versión pública conserva las cabeceras de seguridad en páginas y API", { tag: "@release-smoke" }, async ({ request }) => {
  for (const path of ["/", "/api/territories", "/api/catalog"]) {
    const response = await request.get(path);
    await expect(response).toBeOK();
    expect(response.headers()).toMatchObject({
      "x-frame-options": "DENY",
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
      "permissions-policy": "camera=(), microphone=(), geolocation=(self)",
    });
    expect(response.headers()["x-powered-by"]).toBeUndefined();
  }
});

test("las páginas públicas usan caché larga compatible con el plan gratuito", { tag: "@release-smoke" }, async ({ request }, testInfo) => {
  await checkPageCaches(request, ["/", "/mapa", "/zonas", "/comparador", "/seguridad", "/ruido", "/costo-de-vida", "/ciudades", "/datos"], testInfo);
});

test("las fichas de ciudad generadas están disponibles y cacheadas", { tag: "@release-smoke" }, async ({ request }, testInfo) => {
  expect(additionalCities.length).toBeGreaterThan(0);
  await checkPageCaches(request, additionalCities.map(({ slug }) => "/ciudades/" + slug), testInfo);
});

test("los archivos de OpenStreetMap se sirven con caché pública", { tag: "@release-smoke" }, async ({ request }) => {
  for (const path of ["/datos/amenities-osm.json", "/datos/transport-osm.json"]) {
    const response = await request.get(path);
    await expect(response).toBeOK();
    expect(response.headers()["content-type"]).toContain("application/json");
    expectPublicCache(response, true);
  }
});

test("la versión pública ofrece robots y un sitemap cacheables", { tag: "@release-smoke" }, async ({ request }) => {
  const robotsResponse = await request.get("/robots.txt");
  await expect(robotsResponse).toBeOK();
  expect(robotsResponse.headers()["content-type"]).toContain("text/plain");
  expectPublicCache(robotsResponse);
  const robots = await robotsResponse.text();
  expect(robots).toContain("Disallow: /api/");
  expect(robots).toContain("/sitemap.xml");

  const sitemapResponse = await request.get("/sitemap.xml");
  await expect(sitemapResponse).toBeOK();
  expect(sitemapResponse.headers()["content-type"]).toContain("application/xml");
  expectPublicCache(sitemapResponse);
  const sitemap = await sitemapResponse.text();
  expect(sitemap).toContain("<urlset");
  expect(sitemap).toContain("/ciudades/bogota");
  expect(sitemap).toContain("/datos");

  const sitemapDirective = robots.match(/^Sitemap: (.+)$/m)?.[1];
  expect(sitemapDirective).toBe(new URL("/sitemap.xml", robotsResponse.url()).href);
  const locations = (sitemap.match(/<loc>[^<]+<\/loc>/g) ?? [])
    .map((entry) => entry.replace(/^<loc>|<\/loc>$/g, ""));
  expect(locations.length).toBeGreaterThan(0);
  for (const location of locations) {
    const url = new URL(location);
    expect(url.origin).toBe(new URL(sitemapResponse.url()).origin);
    expect(url.pathname).not.toMatch(/^\/api(?:\/|$)/);
  }
});

test("la API pública entrega las 21 zonas de referencia con su fuente y licencia", { tag: "@release-smoke" }, async ({ request }) => {
  const response = await request.get("/api/territories");
  await expect(response).toBeOK();
  expect(response.headers()["x-powered-by"]).toBeUndefined();
  expectPublicCache(response);
  const collection: TerritoryCollection = await response.json();
  expect(collection.type).toBe("FeatureCollection");
  const reference = collection.features.filter(({ properties }) => properties.sourceUrl === populationMetadata);
  expect(reference.filter(({ properties }) => properties.kind === "comuna")).toHaveLength(16);
  expect(reference.filter(({ properties }) => properties.kind === "corregimiento")).toHaveLength(5);
  expect(new Set(reference.map(({ properties }) => properties.kind + ":" + properties.code)).size).toBe(21);
  for (const { properties } of reference) {
    expect(properties.licenseUrl).toBe(sourceLicense);
    expect(properties.projections).toHaveLength(13);
  }
  const repeated = await request.get("/api/territories");
  await expect(repeated).toBeOK();
  expect(await repeated.json()).toEqual(collection);

  if (!process.env.SMOKE_BASE_URL?.trim()) {
    const etag = response.headers()["etag"];
    expect(etag).toMatch(/^W\/"[a-f0-9]{64}"$/);
    const unchanged = await request.get("/api/territories", { headers: { "If-None-Match": etag } });
    expect(unchanged.status()).toBe(304);
    expect(unchanged.headers()["etag"]).toBe(etag);
    expectPublicCache(unchanged);
    expect(await unchanged.text()).toBe("");
  }
});

test("la API pública presenta el catálogo sin credenciales ni Neon", { tag: "@release-smoke" }, async ({ request }) => {
  const response = await request.get("/api/catalog");
  await expect(response).toBeOK();
  expectPublicCache(response);
  const catalog = await response.json();
  expect(catalog).toMatchObject({
    credentialsRequired: false,
    neonRequired: false,
  });
  expect(catalog.datasets).toHaveLength(10);
  expect(catalog.datasets.find((item: { id: string }) => item.id === "medellin-noise").licenseUrl).toBeNull();
});

test("la versión pública permite consultar una ficha, exportar y leer la serie municipal", { tag: "@release-smoke" }, async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Ciudad Inteligente Colombia");
  await expect(page.getByRole("link", { name: "Ciudad Inteligente Colombia" })).toBeVisible();
  await page.getByLabel("Buscar territorio").fill("Popular");
  await page.getByRole("button", { name: "Popular", exact: true }).click();
  const profile = page.getByRole("region", { name: "Ficha territorial" });
  await expect(profile.getByRole("heading", { name: "Popular", exact: true })).toBeVisible();
  await expect(profile.getByRole("heading", { name: "Transporte dentro de la zona" })).toBeVisible();
  await expect(profile.getByText("Parques · 10", { exact: true })).toBeVisible();
  const conditions = profile.getByRole("region", { name: "Seguridad y condiciones de vida" });
  await expect(conditions.getByText("24,05 %.", { exact: true })).toBeVisible();
  await expect(conditions.getByText("12 homicidios registrados en 2026", { exact: true })).toBeVisible();
  await expect(conditions.getByRole("listitem").filter({ hasText: "166 denuncias de hurto a personas en 2026" })).toContainText("171 en 2025");
  await expect(conditions.getByText("22 denuncias de hurto a residencias en 2026", { exact: true })).toBeVisible();
  await profile.getByText("Datos para conocer la zona", { exact: true }).click();
  await expect(profile.getByRole("link", { name: "Mapas del Área Metropolitana" })).toBeVisible();
  await expect(profile.getByRole("link", { name: "Balances oficiales por comuna y corregimiento" })).toBeVisible();

  await profile.getByRole("link", { name: "Comparar población" }).click();
  const [csv] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Descargar comparación en CSV" }).click(),
  ]);
  expect(csv.suggestedFilename()).toMatch(/^comparacion-medellin-01-.*\.csv$/);
  expect(await csv.failure()).toBeNull();

  await page.getByRole("link", { name: "Inicio", exact: true }).click();
  await page.getByRole("link", { name: "Cifras de seguridad" }).click();
  await expect(page.getByRole("heading", { name: "Seguridad en Medellín" })).toBeVisible();
  await expect(page.getByRole("table", { name: /^Serie de / })).toBeVisible();
});

import { expect, test } from "@playwright/test";

test("copia un enlace que recupera la búsqueda, la zona y el año", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/mapa?buscar=popular");
  const explorer = page.getByRole("region", { name: "Explorar territorios" });
  await explorer.getByRole("button", { name: "Popular", exact: true }).click();
  await explorer.getByLabel("Año de proyección").selectOption("2018");
  await explorer.getByRole("button", { name: "Copiar enlace del mapa" }).click();
  await expect(explorer.getByText("Enlace copiado.", { exact: true })).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link).toBe(page.url());
  await page.goto(link);
  await expect(explorer.getByLabel("Buscar territorio")).toHaveValue("popular");
  await expect(explorer.getByRole("heading", { name: "Popular", exact: true })).toBeVisible();
  await expect(explorer.getByLabel("Año de proyección")).toHaveValue("2018");
});

test("recupera la búsqueda y el tipo territorial desde el enlace del mapa", async ({ page }) => {
  await page.goto("/mapa?tipo=corregimiento&buscar=cristobal");
  const explorer = page.getByRole("region", { name: "Explorar territorios" });
  const search = explorer.getByLabel("Buscar territorio");
  await expect(explorer.getByRole("button", { name: "San Cristóbal", exact: true })).toBeVisible();
  await expect(search).toHaveValue("cristobal");
  await search.fill("palmitas");
  await expect(page).toHaveURL(/tipo=corregimiento&buscar=palmitas/);
  await page.reload();
  await expect(explorer.getByRole("button", { name: /Palmitas/ })).toBeVisible();
  await expect(search).toHaveValue("palmitas");
  await search.clear();
  await expect(page).not.toHaveURL(/buscar=/);
});

test("encuentra una comuna por su código en el directorio y el mapa", async ({ page }) => {
  await page.goto("/zonas");
  const search = page.getByRole("searchbox", { name: "Buscar zona" });
  await search.fill("1");
  await expect(page.getByRole("status")).toHaveText("1 zona encontrada");
  await page.getByRole("button", { name: "Limpiar búsqueda de zonas" }).click();
  await expect(search).toBeFocused();
  await expect(search).toHaveValue("");
  await page.getByText("Comunas (16)", { exact: true }).click();
  await expect(page.getByRole("link", { name: "Popular", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Popular", exact: true }).click();
  const explorer = page.getByRole("region", { name: "Explorar territorios" });
  await expect(explorer.getByRole("heading", { name: "Popular", exact: true })).toBeVisible();
  await explorer.getByLabel("Buscar territorio").fill("02");
  await expect(explorer.getByRole("button", { name: "Santa Cruz", exact: true })).toBeVisible();
  await expect(explorer.getByRole("button", { name: "Popular", exact: true })).toHaveCount(0);
});

test("busca un corregimiento desde el directorio sin escribir tildes", async ({ page }) => {
  await page.goto("/zonas");
  const search = page.getByRole("searchbox", { name: "Buscar zona" });
  await search.fill("zzzz");
  await expect(page.getByRole("status")).toHaveText("No hay zonas que coincidan con la búsqueda.");
  await search.fill("san cristobal");
  await expect(page.getByRole("status")).toHaveText("1 zona encontrada");
  await page.getByRole("link", { name: "San Cristóbal", exact: true }).click();
  await expect(page.getByRole("region", { name: "Ficha territorial" })
    .getByRole("heading", { name: "San Cristóbal", exact: true })).toBeVisible();
});

test("abre una ficha territorial desde el directorio", async ({ page }) => {
  const prefetchedMaps: string[] = [];
  page.on("request", (request) => {
    if (request.headers()["next-router-prefetch"] === "1") {
      const url = new URL(request.url());
      if (url.pathname === "/mapa") prefetchedMaps.push(url.pathname + url.search);
    }
  });

  await page.goto("/zonas");
  await page.waitForLoadState("networkidle");
  prefetchedMaps.length = 0;
  await page.getByText("Comunas (16)", { exact: true }).click();
  const popular = page.getByRole("link", { name: "Popular", exact: true });
  await popular.scrollIntoViewIfNeeded();
  await page.waitForLoadState("networkidle");
  expect(prefetchedMaps).toEqual([]);
  await popular.click();
  await expect(page).toHaveURL(/zona=comuna%3A01/);
  await expect(page.getByRole("region", { name: "Ficha territorial" })
    .getByRole("heading", { name: "Popular", exact: true })).toBeVisible();
});
import type { TerritoryCollection } from "../../src/config/map";

const example: TerritoryCollection = {
  type: "FeatureCollection",
  features: [{
    type: "Feature",
    geometry: { type: "Polygon", coordinates: [[
      [-75.59, 6.24], [-75.56, 6.24], [-75.56, 6.27], [-75.59, 6.27], [-75.59, 6.24],
    ]] },
    properties: {
      code: "01", name: "Belén de prueba", kind: "barrio",
      sourceName: "Fuente de prueba", sourceUrl: "https://example.com",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/", updatedAt: null,
    },
  }],
};

test.beforeEach(async ({ page }) => {
  await page.route("https://tile.openstreetmap.org/**", (route) => route.fulfill({
    contentType: "image/png",
    body: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==", "base64"),
  }));
});

test("aplaza la precarga de destinos públicos hasta que se elige una ruta", async ({ page }) => {
  const prefetched = new Set<string>();
  page.on("request", (request) => {
    if (request.headers()["next-router-prefetch"] === "1") {
      prefetched.add(new URL(request.url()).pathname);
    }
  });

  await page.goto("/mapa");
  const navigation = page.getByRole("navigation", { name: "Navegación principal" });
  const destinations = new Set(await navigation.getByRole("link").evaluateAll((links) =>
    links.map((link) => link.getAttribute("href")).filter((href): href is string => href !== null),
  ));
  const dataLink = navigation.getByRole("link", { name: "Fuentes y datos" });
  await expect(dataLink).toHaveAttribute("href", "/datos");
  await page.waitForLoadState("networkidle");
  expect([...prefetched].filter((path) => destinations.has(path))).toEqual([]);

  await dataLink.click();
  await expect(page).toHaveURL("/datos");
});

test("muestra el mapa base y el estado vacío en móvil", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("/api/territories", (route) => route.fulfill({ json: { ...example, features: [] } }));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Mapa de Medellín" })).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("Todavía no hay límites territoriales publicados.");
  const map = page.getByRole("region", { name: "Mapa interactivo de Medellín" });
  await expect(map.getByRole("link", { name: "OpenStreetMap" })).toBeVisible();
  await expect(map.getByRole("button", { name: "Acercar" })).toBeVisible();
  await expect(map.getByRole("button", { name: "Alejar" })).toBeVisible();
});

test("recupera la ficha enlazada al reintentar una falla de cartografía", async ({ page }) => {
  let requests = 0;
  await page.route("/api/territories", (route) => {
    requests++;
    return requests === 1 ? route.fulfill({ status: 503 }) : route.fulfill({ json: example });
  });
  const { kind, code, name } = example.features[0].properties;
  await page.goto("/mapa?zona=" + encodeURIComponent(kind + ":" + code));
  const retry = page.getByRole("button", { name: "Reintentar carga de límites" });
  await expect(retry).toBeVisible();
  expect(requests).toBe(1);
  await retry.press("Enter");
  await expect(page.getByRole("region", { name: "Ficha territorial" }).getByRole("heading", { name, exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Explorar territorios" }).getByRole("status").first()).toBeFocused();
  await expect(retry).toHaveCount(0);
  expect(requests).toBe(2);
});

test("ofrece reintentar cuando la descarga de límites queda pendiente", async ({ page }) => {
  await page.clock.install();
  let requests = 0;
  await page.route("/api/territories", (route) => {
    requests++;
    if (requests > 1) return route.fulfill({ json: example });
  });
  await page.goto("/mapa");
  await expect.poll(() => requests).toBe(1);
  await page.clock.fastForward(15_000);
  const retry = page.getByRole("button", { name: "Reintentar carga de límites" });
  await expect(retry).toBeVisible();
  expect(requests).toBe(1);
  await retry.click();
  await expect(page.getByRole("region", { name: "Cobertura de límites territoriales" })).toBeVisible();
  expect(requests).toBe(2);
});

test("filtra por nombre y selecciona la ficha desde el polígono y el teclado", async ({ page }) => {
  let amenitiesRequests = 0;
  await page.route("/datos/amenities-osm.json", (route) => {
    amenitiesRequests++;
    return route.continue();
  });
  await page.route("/api/territories", (route) => route.fulfill({ json: example }));
  await page.goto("/mapa");
  await page.getByRole("button", { name: "Barrio", exact: true }).click();
  await page.getByLabel("Buscar territorio").fill("Belen");
  await expect(page.getByRole("status")).toHaveText("1 territorio");
  await page.locator(".leaflet-overlay-pane path").click();
  const detail = page.getByRole("region", { name: "Ficha territorial" });
  await expect(detail.getByRole("heading", { name: "Belén de prueba" })).toBeVisible();
  await expect(detail.getByRole("link", { name: "Licencia de datos" })).toBeVisible();
  await expect(detail.getByRole("link", { name: "Descargar datos de servicios" })).toBeVisible();

  await page.getByRole("button", { name: "Vereda", exact: true }).click();
  await expect(detail).toHaveCount(0);
  await page.getByRole("button", { name: "Barrio", exact: true }).click();
  await page.getByRole("button", { name: "Belén de prueba" }).press("Enter");
  await expect(detail).toBeVisible();
  await expect(detail.getByRole("link", { name: "Descargar datos de servicios" })).toBeVisible();
  expect(amenitiesRequests).toBe(1);
});

test("ofrece las proyecciones oficiales aunque no haya conexión a Neon", async ({ page, request }) => {
  const transportRequests: string[] = [];
  page.on("request", (transportRequest) => {
    if (new URL(transportRequest.url()).pathname === "/datos/transport-osm.json") transportRequests.push(transportRequest.url());
  });
  const response = await request.get("/api/territories");
  expect(response.ok()).toBe(true);
  const { features } = await response.json() as TerritoryCollection;
  expect(features).toHaveLength(21);
  await page.goto("/mapa");
  const coverage = page.getByRole("region", { name: "Cobertura de límites territoriales" });
  await expect(coverage).toContainText("Comuna: 16");
  await expect(coverage).toContainText("Corregimiento: 5");
  await expect(coverage).toContainText("Barrio: 0");
  await expect(coverage).toContainText("Vereda: 0");
  await expect(coverage).toContainText("Sin límites publicados para Barrio y Vereda.");
  await expect(coverage).toContainText("La fecha identifica el producto de referencia; no confirma que los límites estén actualizados.");
  await expect(coverage.getByRole("link", { name: "producto DANE–Medellín del contrato de 2020" }))
    .toHaveAttribute("href", /ec0cb4a3-5774-4eb3-8cd4-d0b4ec1c6682/);
  await expect(coverage.getByRole("link", { name: "CC BY-SA 4.0" }))
    .toHaveAttribute("href", "https://creativecommons.org/licenses/by-sa/4.0/");
  const externalBoundaries = coverage.getByRole("link", { name: "Consultar barrios y veredas en ArcGIS" });
  await expect(externalBoundaries).toHaveAttribute("target", "_blank");
  await expect(externalBoundaries).toHaveAttribute("rel", "noopener noreferrer");
  await expect(externalBoundaries).toHaveAttribute("href", /VC_Limite_Politico_Admtivo/);
  await page.getByRole("button", { name: "Popular", exact: true }).click();
  await expect.poll(() => transportRequests.length).toBe(1);
  const detail = page.getByRole("region", { name: "Ficha territorial" });
  await detail.getByLabel("Año de proyección").selectOption("2026");
  await expect(detail).toContainText("157.097 habitantes proyectados");
  await expect(detail).toContainText("2.274 habitantes proyectados más que en 2025");
  await expect(detail.getByRole("heading", { name: "Transporte dentro de la zona" })).toBeVisible();
  await expect(detail.getByRole("list", { name: "Puntos por modo" })).toHaveText("Metrocable · 2");
  await expect(detail.getByRole("link", { name: "OpenStreetMap", exact: true })).toBeVisible();
  await expect(detail.getByRole("link", { name: "Consultar cifras municipales" })).toHaveAttribute("href", "/seguridad");
  const amenities = detail.getByRole("region", { name: "Servicios y espacios de la zona" });
  await amenities.getByText("Bibliotecas · 2").click();
  await expect(amenities.getByRole("link", { name: "Parque Biblioteca España" })).toBeVisible();
  await expect(amenities.getByText("Parques · 10")).toBeVisible();
  await expect(detail).toContainText("12 lugares con nombre entre bibliotecas y parques");
  const download = await page.request.get("/datos/amenities-osm.json");
  expect(download.ok()).toBe(true);
  expect((await download.json()).license).toContain("/odbl/");
  await detail.getByLabel("Año de proyección").selectOption("2018");
  await expect(detail).toContainText("136.986 habitantes proyectados");
  await expect(detail).toContainText("Para 2018 se proyectan 136.986 habitantes");
});

test("activa las paradas de transporte y filtra modos", async ({ page }) => {
  const transportRequests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/datos/transport-osm.json") transportRequests.push(request.url());
  });
  await page.goto("/mapa");
  const transport = page.getByRole("region", { name: "Transporte", exact: true });
  const map = page.getByRole("region", { name: "Mapa interactivo de Medellín" });
  const toggle = transport.getByLabel("Mostrar transporte en el mapa");
  await expect(map.locator(".transport-stop")).toHaveCount(0);
  await page.waitForLoadState("networkidle");
  expect(transportRequests).toHaveLength(0);
  await toggle.check();
  await expect.poll(() => transportRequests.length).toBe(1);
  await expect(transport.getByRole("button", { name: "Parque Berrío", exact: true })).toBeVisible();
  await expect(map.locator(".transport-stop").first()).toBeVisible();
  await transport.getByRole("button", { name: "Parque Berrío", exact: true }).click();
  await expect(transport.getByRole("link", { name: "Parque Berrío en OpenStreetMap" })).toBeVisible();
  await expect(transport.getByRole("link", { name: "Descargar datos" })).toHaveAttribute("href", "/datos/transport-osm.json");
  expect((await page.request.get("/datos/transport-osm.json")).ok()).toBe(true);
  await transport.getByLabel("Tipo de transporte").selectOption("tram");
  await expect(transport.getByRole("button", { name: "San José", exact: true })).toBeVisible();
  await expect(transport.getByRole("button", { name: "Parque Berrío", exact: true })).toHaveCount(0);
  await toggle.uncheck();
  await expect(map.locator(".transport-stop")).toHaveCount(0);
});

test("permite reintentar la carga de transporte cuando la referencia no está disponible", async ({ page }) => {
  let attempts = 0;
  await page.route("/datos/transport-osm.json", async (route) => {
    attempts += 1;
    if (attempts === 1) await route.fulfill({ status: 503, body: "" });
    else await route.continue();
  });

  await page.goto("/mapa");
  const transport = page.getByRole("region", { name: "Transporte", exact: true });
  const toggle = transport.getByLabel("Mostrar transporte en el mapa");
  await toggle.click();
  await expect(transport.getByRole("status")).toHaveText("No se pudieron cargar las paradas. Marca la casilla para intentarlo de nuevo.");
  await expect(toggle).not.toBeChecked();

  await toggle.check();
  await expect(transport.getByRole("button", { name: "Parque Berrío", exact: true })).toBeVisible();
  expect(attempts).toBe(2);
});

test("ordena paradas cercanas desde un punto y las recalcula al cambiar de modo", async ({ page }) => {
  await page.goto("/mapa");
  const transport = page.getByRole("region", { name: "Transporte", exact: true });
  const map = page.getByRole("region", { name: "Mapa interactivo de Medellín" });
  await transport.getByLabel("Mostrar transporte en el mapa").check();
  await transport.getByRole("button", { name: "Elegir punto de partida" }).click();
  await map.getByRole("button", { name: "Usar centro del mapa" }).press("Enter");

  const nearest = transport.getByRole("region", { name: "Paradas más cercanas" });
  await expect(nearest.getByRole("listitem")).toHaveCount(3);
  await expect(nearest.getByRole("listitem").first()).toContainText(/\d[\d,.]* (m|km)/);
  await expect(map.locator(".proximity-point")).toBeVisible();
  await expect.poll(async () => {
    const marker = await map.locator(".proximity-point").boundingBox();
    const box = await map.locator(".leaflet-container").boundingBox();
    if (!marker || !box) return Infinity;
    return Math.hypot(
      (marker.x + marker.width / 2) - (box.x + box.width / 2),
      (marker.y + marker.height / 2) - (box.y + box.height / 2),
    );
  }).toBeLessThan(7);
  const firstMetro = await nearest.getByRole("button").first().innerText();
  await transport.getByLabel("Tipo de transporte").selectOption("tram");
  await expect(nearest.getByRole("button").first()).not.toHaveText(firstMetro);

  await transport.getByRole("button", { name: "Borrar punto" }).click();
  await expect(nearest).toHaveCount(0);
  await expect(map.locator(".proximity-point")).toHaveCount(0);
  await transport.getByRole("button", { name: "Elegir punto de partida" }).click();
  await map.getByRole("button", { name: "Usar centro del mapa" }).press("Enter");
  await expect(transport.getByRole("button", { name: "Elegir punto de partida" })).toBeFocused();
  await expect(map.locator(".proximity-point")).toBeVisible();
  await expect(nearest.getByRole("listitem")).toHaveCount(3);
});

test("abre y conserva un enlace directo a una ficha territorial", async ({ page }) => {
  await page.goto("/mapa?zona=corregimiento%3A50");
  const detail = page.getByRole("region", { name: "Ficha territorial" });
  await expect(detail.getByRole("heading", { name: "San Sebastián de Palmitas" })).toBeVisible();
  await page.getByRole("button", { name: "Comuna", exact: true }).click();
  await expect(page).not.toHaveURL(/zona=/);
  await page.getByRole("button", { name: "Popular", exact: true }).click();
  await expect(page).toHaveURL(/zona=comuna%3A01/);
  await page.reload();
  await expect(detail.getByRole("heading", { name: "Popular" })).toBeVisible();
});

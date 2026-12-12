import { expect, test } from "@playwright/test";

test("la exploración es pública y la bitácora carece de rutas web", async ({ request }) => {
  expect((await request.get("/mapa")).status()).toBe(200);
  expect((await request.get("/admin")).status()).toBe(404);
  expect((await request.get("/api/admin/geo-sync")).status()).toBe(404);
});

test("las pantallas públicas principales no desbordan una ventana móvil", async ({ page }) => {
  test.setTimeout(120_000);
  const width = 375;
  await page.setViewportSize({ width, height: 812 });

  for (const path of [
    "/zonas",
    "/comparador",
    "/seguridad",
    "/ruido",
    "/costo-de-vida",
    "/ciudades",
    "/datos",
  ]) {
    const response = await page.goto(path);
    expect(response?.ok(), `La ruta ${path} debe cargar`).toBe(true);
    const documentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(documentWidth, `${path} no debe desbordar ${width}px`).toBeLessThanOrEqual(width);
  }
});

test("el catálogo público explica la cobertura y no afirma licencias pendientes", async ({ page }) => {
  let catalogRequests = 0;
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/catalog") catalogRequests += 1;
  });
  await page.goto("/datos");

  await expect(page.getByRole("heading", { name: "Fuentes y conjuntos de datos" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Proyección poblacional de comunas y corregimientos" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Ruido por barrios de Medellín" })).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(10);
  const transit = page.getByRole("article", { name: "Estaciones troncales de TransMilenio" });
  await expect(transit).toContainText("145");
  await expect(transit.getByRole("link", { name: "Consultar estaciones en el mapa de Bogotá: Estaciones troncales de TransMilenio" }))
    .toHaveAttribute("href", "/ciudades/bogota");
  const bogotaNoise = page.getByRole("article", { name: "Mapas estratégicos de ruido de Bogotá" });
  await expect(bogotaNoise).toContainText("2018–2021");
  await expect(bogotaNoise.getByRole("link", { name: /^Consultar el mapa de ruido de Bogotá/ }))
    .toHaveAttribute("href", "/ciudades/bogota#mapa-de-ruido");
  await expect(bogotaNoise.getByRole("link", { name: "Licencia CC BY 4.0 de Mapas estratégicos de ruido de Bogotá; abre en una pestaña nueva" })).toBeVisible();
  await expect(page.getByRole("article", { name: "Calidad del aire en Envigado e Itagüí" })
    .getByRole("link", { name: "Abrir fuente de Calidad del aire en Envigado e Itagüí en una pestaña nueva" }))
    .toHaveAttribute("href", /siata\.gov\.co\/.*Informe_Calidad_Aire_2025_Ajustado\.pdf$/);
  await expect(page.getByRole("article", { name: "Exposición urbana al ruido en el Valle de Aburrá" })
    .getByRole("link", { name: "Abrir fuente de Exposición urbana al ruido en el Valle de Aburrá en una pestaña nueva" }))
    .toHaveAttribute("href", /portalarea\.metropol\.gov\.co\/.*Mapa%202022\.pdf$/);
  await expect(page.getByRole("article", { name: "Variación anual del IPC por ciudad" }))
    .toContainText("octubre de 2026 y noviembre de 2026");
  await expect(page.getByRole("link", { name: "Descargar CSV de Variación anual del IPC por ciudad" }))
    .toHaveAttribute("href", "/costo-de-vida/ipc.csv");
  await expect(page.getByRole("link", { name: "Descargar CSV de Exposición urbana al ruido en el Valle de Aburrá" }))
    .toHaveAttribute("href", "/ruido/municipios.csv");
  await expect(page.getByRole("link", { name: /^Licencia CC BY-SA 4\.0 de / }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "ODbL 1.0" }).first()).toBeVisible();
  for (const name of ["Ruido por barrios de Medellín", "Variación anual del IPC por ciudad"]) {
    await expect(page.getByRole("article", { name }).getByText("No verificada para este conjunto")).toBeVisible();
  }
  await expect(page.getByRole("link", { name: "Descargar el inventario en JSON" })).toHaveAttribute("href", "/api/catalog");
  const sourceLinks = page.getByRole("link", { name: /^Abrir fuente de / });
  await expect(sourceLinks).toHaveCount(10);
  const sourceNames = await sourceLinks.evaluateAll((links) => links.map((link) => link.getAttribute("aria-label")));
  expect(new Set(sourceNames).size).toBe(10);
  await expect(page.getByText("No requiere cuenta, credenciales ni conexión a Neon.")).toBeVisible();
  expect(catalogRequests).toBe(0);
  await page.getByRole("article", { name: "Exposición urbana al ruido en el Valle de Aburrá" })
    .getByRole("link", { name: "Comparar el ruido por municipio: Exposición urbana al ruido en el Valle de Aburrá" }).click();
  await expect(page).toHaveURL(/\/ruido#municipios$/);
  await expect(page.getByRole("heading", { name: "Ruido en el Valle de Aburrá" })).toBeVisible();
});

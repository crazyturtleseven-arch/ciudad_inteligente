import { expect, test } from "@playwright/test";

test("abre la consulta por punto de Bogotá desde el filtro de ruido", async ({ page }) => {
  await page.goto("/ciudades");
  await page.getByRole("combobox", { name: "Indicador disponible" }).selectOption("noise");
  await page.getByRole("link", { name: /Bogotá.*Ruido por punto/ }).click();
  await expect(page).toHaveURL(/\/ciudades\/bogota#mapa-de-ruido$/);
  await expect(page.locator("#mapa-de-ruido").getByRole("button", { name: "Consultar ruido en un punto" })).toBeVisible();
});

test("abre los datos municipales de Medellín desde el filtro de seguridad", async ({ page }) => {
  await page.goto("/ciudades");
  await page.getByRole("combobox", { name: "Indicador disponible" }).selectOption("security");
  await expect(page.getByRole("status")).toHaveText("1 ciudad");
  await page.getByRole("link", { name: /Medellín.*Seguridad municipal/ }).click();
  await expect(page.getByRole("heading", { name: "Seguridad en Medellín" })).toBeVisible();
  await expect(page.getByText(/Casos registrados para todo el municipio/)).toBeVisible();
});

test("combina la búsqueda por departamento con el filtro de indicadores", async ({ page }) => {
  await page.goto("/ciudades");
  await page.getByRole("searchbox", { name: "Buscar ciudad o departamento" }).fill("antioquia");
  const indicator = page.getByRole("combobox", { name: "Indicador disponible" });
  await indicator.selectOption("noise");
  await expect(page.getByRole("link", { name: /Girardota.*Ruido en la cabecera urbana/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Medellín.*Ruido por barrio/ })).toBeVisible();
  await indicator.selectOption("air");
  await expect(page.getByRole("link", { name: /Envigado.*Calidad del aire/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Girardota/ })).toHaveCount(0);
  await page.getByRole("link", { name: /Envigado.*Calidad del aire/ }).click();
  await expect(page).toHaveURL(/\/ciudades\/envigado#local-air$/);
  await expect(page.getByRole("heading", { name: "Calidad del aire en 2025" })).toBeVisible();
});

test("muestra la exposición urbana al ruido de Itagüí", async ({ page }) => {
  await page.goto("/ciudades/itagui");
  const noise = page.getByRole("region", { name: "Exposición al ruido en 2022" });
  await expect(noise).toContainText("22,0 % por encima de 65 dB(A)");
  await expect(noise).toContainText("58,3 % por encima de 55 dB(A)");
  await noise.getByRole("link", { name: "Comparar municipios del Valle de Aburrá" }).click();
  const comparison = page.getByRole("table", { name: "Población urbana expuesta · 2022" });
  await expect(comparison.getByRole("row")).toHaveCount(11);
  await expect(comparison.getByRole("link")).toHaveCount(9);
  await expect(comparison.getByRole("row", { name: /Sabaneta/ })).toContainText("61,5 %");
  const order = page.getByRole("combobox", { name: "Ordenar municipios" });
  const municipalities = comparison.getByRole("rowheader");
  await order.selectOption("daytime-desc");
  await expect(municipalities.nth(0)).toHaveText("Sabaneta");
  await expect(municipalities.nth(2)).toHaveText("Envigado");
  await order.selectOption("nighttime-desc");
  await expect(municipalities.nth(2)).toHaveText("La Estrella");
  await order.selectOption("name");
  await expect(municipalities.nth(0)).toHaveText("Barbosa");
  await comparison.getByRole("link", { name: "Sabaneta", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Mapa de Sabaneta" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Exposición al ruido en 2022" })).toContainText("61,5 %");
});

test("abre el indicador de ruido de Girardota desde la comparación municipal", async ({ page }) => {
  await page.goto("/ruido#municipios");
  await page.getByRole("table", { name: "Población urbana expuesta · 2022" })
    .getByRole("link", { name: "Girardota", exact: true }).click();
  await expect(page).toHaveURL(/\/ciudades\/girardota#local-noise$/);
  await expect(page.getByRole("region", { name: "Exposición al ruido en 2022" })).toContainText("47,4 %");
});

test("abre la ficha de Cúcuta desde su departamento", async ({ page }) => {
  await page.goto("/ciudades");
  await page.getByRole("region", { name: "Norte de Santander", exact: true })
    .getByRole("link", { name: /Cúcuta/ }).click();
  await expect(page.getByRole("heading", { name: "Mapa de Cúcuta" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Precios y presupuesto" })).toContainText(/6,42\s*%/);
  await expect(page.getByRole("region", { name: "Datos disponibles" })).toContainText("Ruido ambiental: pendiente de incorporar para esta ciudad.");
  await expect(page.getByRole("link", { name: "Datos abiertos de Cúcuta" }))
    .toHaveAttribute("href", "https://ide.cucuta.gov.co/ideep_datos_abiertos/");
});

test("busca ciudades y departamentos sin necesidad de tildes", async ({ page }) => {
  await page.goto("/ciudades");
  const search = page.getByRole("searchbox", { name: "Buscar ciudad o departamento" });
  await search.fill("quindio");
  await expect(page.getByRole("region", { name: "Quindío" }).getByRole("link", { name: /Armenia/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Pereira/ })).toHaveCount(0);
  await search.fill("BOGOTA");
  await expect(page.getByRole("link", { name: /Bogotá/ })).toBeVisible();
  await search.fill("sin coincidencias");
  await expect(page.getByRole("status")).toContainText("No encontramos ciudades");
  await page.getByRole("button", { name: "Limpiar búsqueda de ciudades" }).click();
  await expect(search).toBeFocused();
  await expect(search).toHaveValue("");
  await expect(page.getByRole("link", { name: /Pereira/ })).toBeVisible();
});

test("agrupa Envigado e Itagüí en Antioquia y muestra información ambiental local", async ({ page }) => {
  await page.goto("/ciudades");
  const antioquia = page.getByRole("region", { name: "Antioquia" });
  await expect(antioquia.getByRole("link", { name: /^Envigado/ })).toBeVisible();
  await antioquia.getByRole("link", { name: /^Itagüí/ }).click();
  await expect(page.getByRole("heading", { name: "Mapa de Itagüí" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Calidad del aire en 2025" })).toContainText("Casa de Justicia");
});

test("consulta una banda de ruido y comparte el punto con su jornada", async ({ page, request, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const mobileWidth = 375;
  await page.setViewportSize({ width: mobileWidth, height: 812 });
  expect((await request.get("/api/ruido/bogota?lat=&lon=-74")).status()).toBe(400);
  expect((await request.get("/api/ruido/bogota?lat=4.711&lon=-74.0721&jornada=otra")).status()).toBe(400);
  const outside = await request.get("/api/ruido/bogota?lat=6.25&lon=-75.57");
  expect(await outside.json()).toEqual({ day: { status: "outside" }, night: { status: "outside" } });
  const schedules: (string | null)[] = [];
  await page.route("**/api/ruido/bogota?*", (route) => {
    const schedule = new URL(route.request().url()).searchParams.get("jornada");
    schedules.push(schedule);
    return route.fulfill({
      json: { day: { status: "available", label: schedule === "dominical" ? "60,1–65" : "65,1–70" }, night: { status: "outside" } },
    });
  });
  await page.goto("/ciudades/bogota");
  const noisePicker = page.getByRole("button", { name: "Consultar ruido en un punto" });
  await expect(noisePicker).toBeVisible();
  await page.getByRole("navigation", { name: "Indicadores de la ciudad" })
    .getByRole("link", { name: "Ruido por punto" }).press("Enter");
  await expect(page).toHaveURL(/#mapa-de-ruido$/);
  await page.keyboard.press("Tab");
  await expect(noisePicker).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toContainText("Haz clic en el mapa o usa su centro para consultar el ruido.");
  await page.getByRole("button", { name: "Usar centro del mapa" }).focus();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("status")).toHaveCount(0);
  await expect(noisePicker).toBeFocused();
  await noisePicker.click();
  await expect(page.getByRole("status")).toContainText("Haz clic en el mapa o usa su centro para consultar el ruido.");
  await page.getByRole("button", { name: "Usar centro del mapa" }).press("Enter");
  await expect(page.getByText("Haz clic en el mapa o usa su centro para consultar el ruido.", { exact: true })).toHaveCount(0);
  await expect(noisePicker).toBeFocused();
  const noise = page.getByRole("region", { name: "Ruido en el punto elegido" });
  await expect(noise.getByText("65,1–70 dB(A)")).toBeVisible();
  await expect(noise.getByText("Fuera de cobertura")).toBeVisible();
  await noise.getByLabel("Jornada del estudio").selectOption("dominical");
  await expect(noise.getByText("60,1–65 dB(A)")).toBeVisible();
  await noise.getByLabel("Jornada del estudio").selectOption("ordinaria");
  await expect(noise.getByText("65,1–70 dB(A)")).toBeVisible();
  await noise.getByLabel("Jornada del estudio").selectOption("dominical");
  await expect(noise.getByText("60,1–65 dB(A)")).toBeVisible();
  expect(schedules).toEqual(["ordinaria", "dominical"]);
  await expect(noise.getByRole("link", { name: "Fuente diurna" })).toHaveAttribute("href", /jornada-dominical/);
  await noise.getByRole("button", { name: "Copiar enlace del punto" }).click();
  await expect(noise.getByText("Enlace copiado.", { exact: true })).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(Number(new URL(link).searchParams.get("ruidoLat"))).toBeCloseTo(4.665, 3);
  await page.goto(link);
  await expect(noise.getByLabel("Jornada del estudio")).toHaveValue("dominical");
  await expect(noise.getByText("60,1–65 dB(A)")).toBeVisible();
  const documentWidth = await page.locator("body").evaluate((body) => body.scrollWidth);
  expect(documentWidth).toBeLessThanOrEqual(mobileWidth);
  await page.getByRole("button", { name: "Borrar punto" }).click();
  await expect(noise).toHaveCount(0);
});

test("abre el mapa y la fuente de Bogotá desde el directorio nacional", async ({ page }) => {
  let stationRequests = 0;
  page.on("request", (request) => {
    if (request.url().endsWith("/datos/bogota-transmilenio.json")) stationRequests++;
  });
  await page.goto("/");
  await page.getByRole("link", { name: "Ciudades de Colombia" }).click();
  for (const city of ["Medellín", "Bogotá", "Cali", "Barranquilla", "Cartagena", "Bucaramanga"]) {
    await expect(page.getByRole("link", { name: new RegExp("^" + city) })).toBeVisible();
  }
  await page.getByRole("link", { name: /^Bogotá/ }).click();
  await expect(page.getByRole("heading", { name: "Mapa de Bogotá" })).toBeVisible();
  const map = page.getByRole("region", { name: "Mapa interactivo de Bogotá" });
  await expect(map.getByRole("link", { name: "OpenStreetMap" })).toBeVisible();
  await expect(map.getByRole("button", { name: "Acercar" })).toBeVisible();
  await expect(map.getByRole("button", { name: "Alejar" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Datos abiertos de Bogotá" })).toHaveAttribute("href", "https://datosabiertos.bogota.gov.co/");
  const toggle = page.getByRole("checkbox", { name: "Estaciones troncales de TransMilenio (145)" });
  await expect(toggle).not.toBeChecked();
  await expect(page.locator(".city-transit-stop")).toHaveCount(0);
  expect(stationRequests).toBe(0);
  const stationResponse = page.waitForResponse((response) => response.url().endsWith("/datos/bogota-transmilenio.json"));
  await toggle.check();
  expect((await stationResponse).ok()).toBe(true);
  await expect(page.locator(".city-transit-stop")).toHaveCount(145);
  const stationPicker = page.getByRole("button", { name: "Buscar estaciones cercanas" });
  await stationPicker.click();
  await expect(page.getByRole("status")).toContainText("Haz clic en el mapa o usa su centro para buscar estaciones cercanas.");
  await page.getByRole("button", { name: "Usar centro del mapa" }).focus();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("status")).toHaveCount(0);
  await expect(stationPicker).toBeFocused();
  await stationPicker.click();
  await expect(page.getByRole("status")).toContainText("Haz clic en el mapa o usa su centro para buscar estaciones cercanas.");
  await page.getByRole("button", { name: "Usar centro del mapa" }).press("Enter");
  await expect(page.getByText("Haz clic en el mapa o usa su centro para buscar estaciones cercanas.", { exact: true })).toHaveCount(0);
  await expect(stationPicker).toBeFocused();
  const nearby = page.getByRole("region", { name: "Estaciones más cercanas" });
  await expect(nearby.getByRole("listitem")).toHaveCount(3);
  await expect(nearby.getByRole("listitem").first()).toContainText(/\d+\s*(m|km)/);
  await toggle.uncheck();
  await expect(page.locator(".city-transit-stop")).toHaveCount(0);
  await expect(nearby).toHaveCount(0);
  await toggle.check();
  await expect(page.locator(".city-transit-stop")).toHaveCount(145);
  expect(stationRequests).toBe(1);
});

import { expect, test } from "@playwright/test";

test("descarga la exposición urbana al ruido con sus umbrales", async ({ page, request }) => {
  await page.goto("/ruido#municipios");
  await expect(page.getByRole("link", { name: "Descargar comparación municipal en CSV" }))
    .toHaveAttribute("href", "/ruido/municipios.csv");
  const response = await request.get("/ruido/municipios.csv");
  await expect(response).toBeOK();
  expect(response.headers()["content-disposition"]).toContain("ruido-valle-de-aburra-2022.csv");
  const rows = (await response.text()).trim().split("\r\n");
  expect(rows).toHaveLength(11);
  expect(rows[0]).toContain("más de 65 dB(A)");
  expect(rows[0]).toContain("más de 55 dB(A)");
  expect(rows).toContain('"Itagüí";2022;22,0;58,3');
});

test("ordena la exposición municipal en ambas direcciones e identifica la columna", async ({ page }) => {
  await page.goto("/ruido#municipios");
  const table = page.getByRole("table", { name: "Población urbana expuesta · 2022" });
  const order = page.getByLabel("Ordenar municipios");
  const daytimeHeader = table.getByRole("columnheader", { name: /Día/ });
  const nighttimeHeader = table.getByRole("columnheader", { name: /Noche/ });

  await expect(table.getByRole("columnheader", { name: "Municipio" })).toHaveAttribute("aria-sort", "ascending");
  await order.selectOption("daytime-desc");
  await expect(daytimeHeader).toHaveAttribute("aria-sort", "descending");
  const daytimeDescending = (await table.locator("tbody tr td:nth-of-type(1)").allTextContents())
    .map((value) => Number(value.replace("%", "").trim().replace(",", ".")));
  expect(daytimeDescending).toEqual([...daytimeDescending].sort((a, b) => b - a));

  await expect(page.getByText("Municipios ordenados por:"))
    .toHaveText("Municipios ordenados por: mayor exposición de día.");
  await order.selectOption("daytime-asc");
  await expect(daytimeHeader).toHaveAttribute("aria-sort", "ascending");
  const daytimeAscending = (await table.locator("tbody tr td:nth-of-type(1)").allTextContents())
    .map((value) => Number(value.replace("%", "").trim().replace(",", ".")));
  expect(daytimeAscending).toEqual([...daytimeAscending].sort((a, b) => a - b));

  await order.selectOption("nighttime-asc");
  await expect(nighttimeHeader).toHaveAttribute("aria-sort", "ascending");
  expect(await daytimeHeader.getAttribute("aria-sort")).toBeNull();
  const nighttimeAscending = (await table.locator("tbody tr td:nth-of-type(2)").allTextContents())
    .map((value) => Number(value.replace("%", "").trim().replace(",", ".")));
  expect(nighttimeAscending).toEqual([...nighttimeAscending].sort((a, b) => a - b));
});

test("comparte la comparación de dos barrios y la recupera al abrir el enlace", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/ruido");
  const search = page.getByRole("searchbox", { name: "Buscar barrio" });
  await search.fill("Andalucía");
  await page.getByRole("button", { name: "Agregar Andalucía a la comparación" }).press("Enter");
  await expect(search).toBeFocused();
  await search.fill("Ocho de Marzo");
  await page.getByRole("button", { name: "Agregar Ocho de Marzo a la comparación" }).press("Enter");
  const comparison = page.getByRole("region", { name: "Comparación de ruido" });
  await expect(comparison.getByRole("heading", { name: "Comparación de ruido" })).toBeFocused();
  await expect(comparison).toContainText("57,31 dB(A)");
  await expect(comparison).toContainText("54,07 dB(A)");
  const downloadLink = comparison.getByRole("link", { name: "Descargar comparación de barrios en CSV" });
  const csv = decodeURIComponent((await downloadLink.getAttribute("href"))!.split(",")[1]);
  expect(csv.trim().split("\r\n")).toHaveLength(3);
  expect(csv).toContain('"Andalucía";2022;60,53;57,31;');
  expect(csv).toContain("#page=30");
  const difference = comparison.locator("dl[aria-label='Diferencia entre las lecturas']");
  await expect(difference).toContainText("4,13 dB(A) más en Andalucía");
  await expect(difference).toContainText("3,24 dB(A) más en Andalucía");
  await comparison.getByRole("button", { name: "Copiar enlace de la comparación de ruido" }).click();
  await expect(comparison.getByText("Enlace copiado.", { exact: true })).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(new URL(link).searchParams.get("barrio1")).toBe("Andalucía:30");
  await page.goto(link);
  await expect(comparison).toContainText("57,31 dB(A)");
  await expect(comparison).toContainText("54,07 dB(A)");
  await comparison.getByRole("button", { name: "Quitar Andalucía de la comparación" }).press("Enter");
  await expect(search).toBeFocused();
  await expect(comparison).not.toContainText("Andalucía");
  await search.fill("Parque Norte");
  await page.getByRole("button", { name: "Agregar Parque Norte a la comparación" }).click();
  await expect(difference.getByText("Sin datos suficientes", { exact: true })).toHaveCount(2);
});

test("muestra y enfoca un enlace de respaldo cuando falla la copia", async ({ page }) => {
  await page.goto("/ruido");
  const search = page.getByRole("searchbox", { name: "Buscar barrio" });
  await search.fill("Andalucía");
  await page.getByRole("button", { name: "Agregar Andalucía a la comparación" }).click();
  await search.fill("Ocho de Marzo");
  await page.getByRole("button", { name: "Agregar Ocho de Marzo a la comparación" }).click();

  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error("clipboard unavailable")) },
    });
  });

  const comparison = page.getByRole("region", { name: "Comparación de ruido" });
  await comparison.getByRole("button", { name: "Copiar enlace de la comparación de ruido" }).click();
  await expect(comparison.getByText("No se pudo copiar automáticamente.", { exact: false })).toBeVisible();
  const fallback = comparison.getByRole("textbox", { name: "Selecciona y copia este enlace" });
  await expect(fallback).toBeFocused();
  await expect(fallback).toHaveValue(/barrio1=Andaluc%C3%ADa%3A30.*barrio2=Ocho\+de\+Marzo%3A\d+/);
});

test("recupera el barrio de ruido desde el enlace y lo limpia al cambiar de comuna", async ({ page }) => {
  await page.goto("/mapa?zona=comuna%3A09");
  const selector = page.getByLabel("Barrio de la Comuna 9");
  await selector.selectOption("Ocho de Marzo");
  await expect(page).toHaveURL(/barrioRuido=Ocho\+de\+Marzo/);
  await page.reload();
  await expect(selector).toHaveValue("Ocho de Marzo");
  await expect(page.getByText("54,07 dB(A)")).toBeVisible();
  await page.getByRole("region", { name: "Explorar territorios" }).getByRole("button", { name: "Santa Cruz", exact: true }).click();
  await expect(page.getByLabel("Barrio de la Comuna 2")).toHaveValue("Santa Cruz");
  await expect(page).not.toHaveURL(/barrioRuido=/);
});

test("abre el selector de ruido en Villa Hermosa, San Javier, Guayabal y Belén", async ({ page }) => {
  for (const [code, count, startingNeighborhood] of [
    ["08", 18, "Villa Hermosa"],
    ["13", 19, "San Javier No 1"],
    ["15", 10, "Guayabal"],
    ["16", 21, "Belén"],
  ] as const) {
    await page.goto("/mapa?zona=comuna%3A" + code);
    const selector = page.getByRole("region", { name: "Ruido ambiental por barrio" }).getByLabel("Barrio de la Comuna " + Number(code));
    await expect(selector).toHaveValue(startingNeighborhood);
    await expect(selector.getByRole("option")).toHaveCount(count);
  }
  const belen = page.getByLabel("Barrio de la Comuna 16");
  await belen.selectOption("Altavista");
  await expect(page.getByText("Sin lectura conciliada para este barrio.")).toBeVisible();
});

test("mantiene sin asignar una lectura de ruido cuando hay dos barrios homónimos", async ({ page }) => {
  await page.goto("/mapa?zona=comuna%3A06");
  const noise = page.getByRole("region", { name: "Ruido ambiental por barrio" });
  const neighborhood = noise.getByLabel("Barrio de la Comuna 6");
  await expect(neighborhood.getByRole("option")).toHaveCount(12);
  await expect(noise.getByText("56,64 dB(A)")).toBeVisible();
  await neighborhood.selectOption("La Esperanza");
  await expect(noise.getByText("Sin lectura conciliada para este barrio.")).toBeVisible();
});

test("conserva los sectores numerados en su comuna", async ({ page }) => {
  await page.goto("/mapa?zona=comuna%3A03");
  const noise = page.getByRole("region", { name: "Ruido ambiental por barrio" });
  const manrique = noise.getByLabel("Barrio de la Comuna 3");
  await expect(manrique.getByRole("option")).toHaveCount(15);
  await manrique.selectOption("Manrique Central No 2");
  await expect(noise.getByText("63,09 dB(A)")).toBeVisible();
  await expect(manrique.getByRole("option", { name: "Campo Valdés No 1", exact: true })).toHaveCount(0);
  await page.getByRole("region", { name: "Explorar territorios" }).getByRole("button", { name: "Aranjuez", exact: true }).click();
  const aranjuez = noise.getByLabel("Barrio de la Comuna 4");
  await expect(aranjuez.getByRole("option")).toHaveCount(14);
  await aranjuez.selectOption("Manrique Central No 1");
  await expect(noise.getByText("62,92 dB(A)")).toBeVisible();
});

test("distingue Aldea Pablo VI de Pablo VI en las fichas del mapa", async ({ page }) => {
  await page.goto("/mapa?zona=comuna%3A01");
  const noise = page.getByRole("region", { name: "Ruido ambiental por barrio" });
  const popular = noise.getByLabel("Barrio de la Comuna 1");
  await expect(popular.getByRole("option")).toHaveCount(12);
  await expect(noise.getByText("62,09 dB(A)")).toBeVisible();
  await expect(popular.getByRole("option", { name: "Aldea Pablo VI", exact: true })).toHaveCount(1);
  await expect(popular.getByRole("option", { name: "Pablo VI", exact: true })).toHaveCount(0);
  await page.getByRole("region", { name: "Explorar territorios" }).getByRole("button", { name: "Santa Cruz", exact: true }).click();
  const santaCruz = noise.getByLabel("Barrio de la Comuna 2");
  await expect(santaCruz.getByRole("option")).toHaveCount(11);
  await expect(santaCruz.getByRole("option", { name: "Pablo VI", exact: true })).toHaveCount(1);
  await expect(noise.getByText("60,43 dB(A)")).toBeVisible();
});

test("muestra las lecturas verificadas y conserva barrios con datos faltantes", async ({ page }) => {
  await page.goto("/mapa?zona=comuna%3A14");
  const noise = page.getByRole("region", { name: "Ruido ambiental por barrio" });
  const poblado = noise.getByLabel("Barrio de la Comuna 14");
  await expect(poblado.getByRole("option")).toHaveCount(23);
  await expect(noise.getByText("67,28 dB(A)")).toBeVisible();
  await poblado.selectOption("Simesa");
  await expect(noise.getByText("Sin lectura conciliada para este barrio.")).toBeVisible();
  await page.getByRole("region", { name: "Explorar territorios" }).getByRole("button", { name: "La Candelaria", exact: true }).click();
  const candelaria = noise.getByLabel("Barrio de la Comuna 10");
  await expect(candelaria.getByRole("option")).toHaveCount(17);
  await expect(noise.getByText("67,10 dB(A)")).toBeVisible();
  await candelaria.selectOption("Guayaquil");
  await expect(noise.getByText("Sin dato", { exact: true })).toHaveCount(2);
});

test("consulta los barrios de Laureles y La América desde sus fichas", async ({ page }) => {
  await page.goto("/mapa?zona=comuna%3A11");
  const noise = page.getByRole("region", { name: "Ruido ambiental por barrio" });
  const laureles = noise.getByLabel("Barrio de la Comuna 11");
  await expect(laureles.locator("option")).toHaveCount(15);
  await laureles.selectOption("Carlos E Restrepo");
  await expect(noise.getByText("66,68 dB(A)")).toBeVisible();
  await page.getByRole("region", { name: "Explorar territorios" }).getByRole("button", { name: "La América", exact: true }).click();
  const america = noise.getByLabel("Barrio de la Comuna 12");
  await expect(america).toHaveValue("La América");
  await expect(america.locator("option")).toHaveCount(13);
  await expect(noise.getByText("62,89 dB(A)")).toBeVisible();
});

test("la ficha de la Comuna 9 muestra el ruido al seleccionar un barrio", async ({ page }) => {
  await page.goto("/mapa?zona=comuna%3A09");
  const noise = page.getByRole("region", { name: "Ruido ambiental por barrio" });
  const neighborhood = noise.getByLabel("Barrio de la Comuna 9");
  await expect(neighborhood).toHaveValue("Buenos Aires");
  await expect(neighborhood.locator("option")).toHaveCount(17);
  await expect(noise.getByText("69,19 dB(A)")).toBeVisible();
  await expect(noise.getByText("64,96 dB(A)")).toBeVisible();
  await neighborhood.selectOption("Ocho de Marzo");
  await expect(noise.getByText("54,07 dB(A)")).toBeVisible();
});

test("muestra el ruido de la Comuna 9 en móvil sin desbordamiento horizontal", async ({ page }) => {
  const mobileWidth = 375;
  await page.setViewportSize({ width: mobileWidth, height: 812 });
  await page.goto("/mapa?zona=comuna%3A09");
  const noise = page.getByRole("region", { name: "Ruido ambiental por barrio" });
  await expect(noise.getByLabel("Barrio de la Comuna 9")).toHaveValue("Buenos Aires");
  await expect(noise.getByText("69,19 dB(A)")).toBeVisible();
  await expect(noise.getByRole("link", { name: "Informe del Área Metropolitana" })).toBeVisible();
  const documentWidth = await page.locator("body").evaluate((body) => body.scrollWidth);
  expect(documentWidth).toBeLessThanOrEqual(mobileWidth);
});

test("encuentra el ruido diurno y nocturno de un barrio con su fuente", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Ruido ambiental", exact: true }).click();
  const search = page.getByRole("searchbox", { name: "Buscar barrio" });
  const table = page.getByRole("table", { name: "Indicadores de ruido de día y noche por barrio" });
  const pagination = page.getByRole("navigation", { name: "Páginas de resultados de ruido" });
  const resultStatus = page.getByRole("status").first();
  await expect(table.getByRole("row")).toHaveCount(21);
  await expect(resultStatus).toHaveText("Registros 1 a 20 de 270");
  await expect(pagination.getByRole("status")).toHaveText("Página 1 de 14");
  await pagination.getByRole("button", { name: "Siguiente" }).click();
  await expect(resultStatus).toHaveText("Registros 21 a 40 de 270");
  await expect(pagination.getByRole("status")).toHaveText("Página 2 de 14");
  await search.fill("  ANDALUCIA  ");
  const row = page.getByRole("row", { name: /Andalucía/ });
  await expect(row.getByRole("cell")).toHaveText(["60,53", "57,31"]);
  await expect(row.getByRole("link")).toHaveAttribute("href", /#page=30$/);
  await search.fill("Altavista");
  await expect(page.getByRole("row", { name: /Altavista.*PDF pág\./ })).toHaveCount(2);
  await search.fill("Parque Norte");
  await expect(page.getByRole("row", { name: /Parque Norte/ }).getByRole("cell")).toHaveText(["Sin dato", "Sin dato"]);
  await search.fill("zzz");
  await expect(resultStatus).toHaveText("No hay coincidencias en el estudio.");
  await page.getByRole("button", { name: "Limpiar búsqueda de barrios" }).click();
  await expect(search).toBeFocused();
  await expect(search).toHaveValue("");
  await expect(resultStatus).toHaveText("Registros 1 a 20 de 270");
});

import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test("recalcula la tasa de parques cuando cambia el año de población", async ({ page }) => {
  await page.goto("/comparador?zona1=01&zona2=02&anio=2018");
  const rates = page.getByRole("checkbox", { name: "Mostrar tasas por cada 10.000 habitantes" });
  await rates.check();
  await expect(page).toHaveURL(/tasas=1/);
  const parks = page.getByRole("row", { name: /Parques con nombre/ });
  await expect(parks).toContainText("0,73 por 10.000");
  await page.getByLabel("Año", { exact: true }).selectOption("2030");
  await expect(parks).toContainText("0,61 por 10.000");
  await expect(page.getByText(/población proyectada para 2030\./)).toBeVisible();
  await page.reload();
  await expect(rates).toBeChecked();
  await expect(parks).toContainText("0,61 por 10.000");
  await rates.uncheck();
  await expect(page).not.toHaveURL(/tasas=/);
});

test("descarga las cifras y fuentes de la selección en CSV", async ({ page }) => {
  await page.goto("/comparador?zona1=01&zona2=02&anio=2018");
  const csvLink = page.getByRole("link", { name: "Descargar comparación en CSV" });
  await expect(csvLink).toHaveAttribute("download", "comparacion-medellin-01-02-2018.csv");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    csvLink.click(),
  ]);
  expect(download.suggestedFilename()).toBe("comparacion-medellin-01-02-2018.csv");
  const csv = await readFile(await download.path(), "utf8");
  expect(csv.trim().split("\r\n")).toHaveLength(19);
  expect(csv).toMatch(/"Popular","Parques con nombre por cada 10\.000 habitantes","0\.73","2018","\d{4}-\d{2}-\d{2}","https:\/\//);
  expect(csv).toContain('"Popular","Habitantes proyectados","136986","2018"');
  expect(csv).toContain('"Santa Cruz","Habitantes proyectados","113064","2018"');
  expect(csv).toContain('"Popular","Variación frente al año anterior","","2018"');
  expect(csv).toContain('"Popular","Variación porcentual frente al año anterior (%)","","2018"');
  expect(csv).toMatch(/"Bibliotecas con nombre","\d+","","\d{4}-\d{2}-\d{2}","https:\/\//);
  await page.getByText("Ver serie anual completa", { exact: true }).click();
  const [series] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Descargar serie anual en CSV" }).click(),
  ]);
  expect(series.suggestedFilename()).toBe("serie-poblacion-medellin-01-02.csv");
  const history = await readFile(await series.path(), "utf8");
  expect(history.trim().split("\r\n")).toHaveLength(27);
  expect(history).toContain('"2018","01","Popular","136986",""');
  expect(history).toContain('"2026","01","Popular","157097","2274","1.47"');
  expect(history).toContain('"2030","01","Popular","164029"');
});

test("comparte las zonas y el año aunque se usen los valores iniciales", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/comparador");
  const labels = ["Primera zona", "Segunda zona", "Año"];
  const selection = await Promise.all(labels.map((label) => page.getByLabel(label, { exact: true }).inputValue()));
  await page.getByRole("button", { name: "Copiar enlace de la comparación" }).click();
  await expect(page.getByText("Enlace copiado.", { exact: true })).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  const params = new URL(link).searchParams;
  expect(["zona1", "zona2", "anio"].map((key) => params.get(key))).toEqual(selection);
  await page.goto(link);
  for (const [index, label] of labels.entries()) {
    await expect(page.getByLabel(label, { exact: true })).toHaveValue(selection[index]);
  }
});

test("anuncia la alternativa cuando no se puede copiar el enlace", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error("denied")) },
    });
  });
  await page.goto("/comparador");
  await page.getByRole("button", { name: "Copiar enlace de la comparación" }).click();
  await expect(page.getByText(
    "No se pudo copiar automáticamente. Puedes seleccionar y copiar el enlace que aparece a continuación.",
    { exact: true },
  )).toBeVisible();
  const fallback = page.getByLabel("Selecciona y copia este enlace", { exact: true });
  await expect(fallback).toHaveValue(/\/comparador\?/);
  await expect(fallback).toBeFocused();
  const selectedText = await fallback.evaluate((input: HTMLInputElement) =>
    input.value.slice(input.selectionStart ?? 0, input.selectionEnd ?? 0));
  expect(selectedText).toBe(await fallback.inputValue());
});

test("compara dos zonas verificadas de forma pública y cambia el año", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Comparar población" }).click();
  await expect(page.getByRole("heading", { name: "Comparar población" })).toBeVisible();
  await page.getByLabel("Primera zona").selectOption("01");
  await page.getByLabel("Segunda zona").selectOption("02");
  await page.getByLabel("Año", { exact: true }).selectOption("2018");
  const projection = page.getByRole("table", { name: "Habitantes proyectados en 2018" });
  await expect(projection.getByRole("row", { name: /Popular/ })).toContainText("136.986");
  await expect(projection.getByRole("row", { name: /Popular/ })).toContainText("Sin datos");
  await expect(page.getByRole("status")).toContainText("23.922 habitantes proyectados más que Santa Cruz");
  await page.getByLabel("Año", { exact: true }).selectOption("2026");
  const currentProjection = page.getByRole("table", { name: "Habitantes proyectados en 2026" });
  await expect(currentProjection.getByRole("row", { name: /Popular/ })).toContainText("+2.274");
  await expect(currentProjection.getByRole("row", { name: /Popular/ })).toContainText(/\+1,47\s*%/);
  await page.getByLabel("Año", { exact: true }).selectOption("2030");
  await expect(page.getByRole("status")).toContainText("31.137 habitantes proyectados más que Santa Cruz");
  await expect(page.getByRole("link", { name: "Fuente oficial de las proyecciones" })).toBeVisible();
  await page.getByText("Ver serie anual completa", { exact: true }).click();
  const history = page.getByRole("table", { name: "Serie anual de habitantes proyectados" });
  const chart = page.getByRole("group", { name: "Elegir año en el gráfico de Popular y Santa Cruz" });
  await expect(chart.getByRole("button", { name: "2030", pressed: true })).toBeVisible();
  await chart.getByRole("button", { name: "2018" }).press("Enter");
  await expect(chart.getByRole("button", { name: "2018", pressed: true })).toBeVisible();
  await expect(page.getByLabel("Año", { exact: true })).toHaveValue("2018");
  await expect(page).toHaveURL(/anio=2018/);
  await expect(history.getByRole("row")).toHaveCount(14);
  await expect(history.getByRole("row", { name: /2018/ })).toContainText("113.064");
  await expect(history.getByRole("row", { name: /2030/ })).toContainText("164.029");
  await chart.getByRole("button", { name: "2030" }).click();
  await page.getByRole("link", { name: "Popular", exact: true }).click();
  const territory = page.getByRole("region", { name: "Ficha territorial" });
  await expect(territory.getByRole("heading", { name: "Popular" })).toBeVisible();
  const year = territory.getByLabel("Año de proyección");
  await expect(year).toHaveValue("2030");
  await year.selectOption("2018");
  await expect(page).toHaveURL(/zona=comuna%3A01&anio=2018/);
  await page.reload();
  await expect(year).toHaveValue("2018");
  await territory.getByRole("link", { name: "Comparar población" }).click();
  await expect(page.getByLabel("Primera zona")).toHaveValue("01");
  await expect(page.getByLabel("Año", { exact: true })).toHaveValue("2018");
});

test("abre una ficha del mapa desde la comparación sin precargar las otras zonas", async ({ page }) => {
  const prefetchedMaps: string[] = [];
  page.on("request", (request) => {
    if (request.headers()["next-router-prefetch"] === "1") {
      const url = new URL(request.url());
      if (url.pathname === "/mapa" && url.searchParams.has("zona")) {
        prefetchedMaps.push(url.pathname + url.search);
      }
    }
  });

  await page.goto("/comparador?zona1=01&zona2=02&anio=2018");
  await page.waitForLoadState("networkidle");
  prefetchedMaps.length = 0;
  const popular = page.getByRole("link", { name: "Popular", exact: true });
  await popular.scrollIntoViewIfNeeded();
  await page.waitForLoadState("networkidle");
  expect(prefetchedMaps).toEqual([]);
  await popular.click();
  await expect(page).toHaveURL(/zona=comuna%3A01/);
  await expect(page.getByRole("region", { name: "Ficha territorial" })
    .getByRole("heading", { name: "Popular", exact: true })).toBeVisible();
});

test("compara tres zonas verificadas y conserva la tercera en la serie y el CSV", async ({ page }) => {
  await page.goto("/comparador?zona1=01&zona2=02&anio=2018");
  await page.getByRole("button", { name: "Agregar tercera zona" }).click();
  await page.getByLabel("Tercera zona (opcional)").selectOption("50");
  await expect(page).toHaveURL(/zona3=50/);
  expect(["zona1", "zona2", "anio", "zona3"].map((key) => new URL(page.url()).searchParams.get(key)))
    .toEqual(["01", "02", "2018", "50"]);

  const projection = page.getByRole("table", { name: "Habitantes proyectados en 2018" });
  await expect(projection.getByRole("row")).toHaveCount(4);
  await expect(projection.getByRole("row", { name: /San Sebastián de Palmitas/ })).toBeVisible();
  await expect(page.getByRole("status")).toContainText("mayor población proyectada");

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Descargar comparación en CSV" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("comparacion-medellin-01-02-50-2018.csv");
  const csv = await readFile(await download.path(), "utf8");
  expect(csv).toContain('"San Sebastián de Palmitas","Habitantes proyectados"');

  await page.getByText("Ver serie anual completa", { exact: true }).click();
  const history = page.getByRole("table", { name: "Serie anual de habitantes proyectados" });
  await expect(history.getByRole("columnheader", { name: "San Sebastián de Palmitas" })).toBeVisible();
  const chart = page.getByRole("group", { name: /gráfico de Popular y Santa Cruz y San Sebastián de Palmitas/ });
  await expect(chart.getByRole("button", { name: "2018" })).toHaveAttribute(
    "aria-label",
    /2018: Popular: 136\.986 habitantes proyectados; Santa Cruz: 113\.064 habitantes proyectados; San Sebastián de Palmitas: [\d.]+ habitantes proyectados/,
  );
  await page.reload();
  await expect(page.getByLabel("Tercera zona (opcional)")).toHaveValue("50");
});

test("mueve el foco al añadir o quitar la tercera zona con teclado", async ({ page }) => {
  await page.goto("/comparador");
  const addThird = page.getByRole("button", { name: "Agregar tercera zona" });
  await addThird.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Tercera zona (opcional)")).toBeFocused();

  const removeThird = page.getByRole("button", { name: "Quitar zona" });
  await removeThird.focus();
  await page.keyboard.press("Enter");
  await expect(addThird).toBeFocused();
});

test("restaura una comparación compartida y guarda los cambios en su URL", async ({ page }) => {
  await page.goto("/comparador?zona1=50&zona2=02&anio=2018");
  await expect(page.getByLabel("Primera zona")).toHaveValue("50");
  await expect(page.getByLabel("Segunda zona")).toHaveValue("02");
  await expect(page.getByLabel("Año", { exact: true })).toHaveValue("2018");
  const mapped = page.getByRole("table", { name: "Transporte, bibliotecas y parques" });
  await expect(mapped.getByRole("row")).toHaveCount(4);
  const parks = mapped.getByRole("row", { name: /Parques con nombre/ }).getByRole("cell");
  await expect(parks).toHaveCount(2);
  const parkCounts = await parks.allTextContents();
  expect(parkCounts.every((value) => /^\d[\d.]*$/.test(value))).toBe(true);
  await page.getByLabel("Año", { exact: true }).selectOption("2030");
  await expect(page).toHaveURL(/zona1=50&zona2=02&anio=2030/);
  await expect(parks).toHaveText(parkCounts);
  await page.reload();
  await expect(page.getByRole("table", { name: "Habitantes proyectados en 2030" })).toBeVisible();
});

test("mantiene el contraste WCAG de las series del gráfico", async ({ page }) => {
  await page.goto("/comparador?zona1=01&zona2=02&anio=2018");
  await page.getByRole("button", { name: "Agregar tercera zona" }).click();
  await page.getByLabel("Tercera zona (opcional)").selectOption("50");
  await page.getByText("Ver serie anual completa", { exact: true }).click();

  const chart = page.getByRole("group", { name: /gráfico de Popular y Santa Cruz y San Sebastián/ });
  const figure = page.locator("figure").filter({ has: chart });
  const colors = await figure.locator("figcaption > span > span").evaluateAll((swatches) =>
    swatches.map((swatch) => {
      const cssColor = getComputedStyle(swatch).backgroundColor;
      const context = document.createElement("canvas").getContext("2d");
      if (!context) throw new Error("Canvas 2D context is unavailable");
      context.fillStyle = cssColor;
      context.fillRect(0, 0, 1, 1);
      const pixel = context.getImageData(0, 0, 1, 1).data;
      return { cssColor, red: pixel[0], green: pixel[1], blue: pixel[2] };
    }),
  );
  expect(colors).toHaveLength(3);
  expect(new Set(colors.map(({ cssColor }) => cssColor)).size).toBe(3);

  const contrastRatios = colors.map(({ red, green, blue }) => {
    const linearize = (channel: number) => {
      const value = channel / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    };
    const luminance = 0.2126 * linearize(red) + 0.7152 * linearize(green) + 0.0722 * linearize(blue);
    return 1.05 / (luminance + 0.05);
  });

  for (const [index, ratio] of contrastRatios.entries()) {
    expect(ratio, `${colors[index].cssColor} against white`).toBeGreaterThanOrEqual(3);
  }
});

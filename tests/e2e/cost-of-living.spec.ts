import { expect, test } from "@playwright/test";

test("descarga el IPC por ciudad como CSV", async ({ page, request }) => {
  await page.goto("/costo-de-vida");
  const downloadLink = page.getByRole("link", { name: "Descargar tabla del IPC en CSV" });
  await expect(downloadLink).toHaveAttribute("href", "/costo-de-vida/ipc.csv");
  const response = await request.get("/costo-de-vida/ipc.csv");
  await expect(response).toBeOK();
  expect(response.headers()["content-type"]).toContain("text/csv");
  expect(response.headers()["content-disposition"]).toContain("ipc-colombia.csv");
  const rows = (await response.text()).trim().split("\r\n");
  expect(rows).toHaveLength(25);
  expect(rows).toContain('"Medellín";noviembre de 2026;7,17;7,11;0,06');
  expect(rows).toContain('"Nacional";noviembre de 2026;6,62;6,30;0,32');
});

test("abre el dato de Medellín desde el filtro de precios", async ({ page }) => {
  await page.goto("/ciudades");
  await page.getByRole("combobox", { name: "Indicador disponible" }).selectOption("prices");
  await page.getByRole("link", { name: /Medellín.*Precios/ }).click();
  await expect(page).toHaveURL(/\/costo-de-vida#ipc-medellin$/);
  await expect(page.getByRole("row", { name: /Medellín/ })).toContainText("7,17 %");
});

test("abre la ficha de Pereira desde la tabla del IPC", async ({ page }) => {
  await page.goto("/costo-de-vida#precios");
  await page.getByRole("link", { name: "Pereira", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Mapa de Pereira" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Precios y presupuesto" })).toContainText(/7,26\s*%/);
  await expect(page.getByRole("link", { name: "Datos abiertos de Pereira" })).toBeVisible();
});

test("muestra la variación local de precios y abre la calculadora desde el mapa de Bogotá", async ({ page }) => {
  await page.goto("/ciudades/bogota");
  const indicators = page.getByRole("navigation", { name: "Indicadores de la ciudad" });
  await indicators.getByRole("link", { name: "Precios y presupuesto" }).press("Enter");
  await expect(page).toHaveURL(/\/ciudades\/bogota#local-prices$/);
  await expect(page.getByRole("heading", { name: "Precios y presupuesto" })).toBeFocused();
  const prices = page.getByRole("region", { name: "Precios y presupuesto" });
  await expect(prices).toContainText(/6,35\s*% de variación anual del IPC en Bogotá/);
  await expect(prices).toContainText("IPC nacional del mismo periodo: 6,62 %");
  await expect(prices).toContainText("La variación de la ciudad fue 0,27 puntos porcentuales menor.");
  await expect(prices).toContainText("En octubre de 2026, la variación anual en Bogotá fue de 5,89 %.");
  await expect(prices).toContainText("Entre ambos cortes, la tasa anual subió 0,46 puntos porcentuales.");
  await expect(prices.getByRole("link", { name: "Comparar el IPC de otras ciudades" }))
    .toHaveAttribute("href", "/costo-de-vida#ipc-bogota");
  await prices.getByRole("link", { name: "Calcular mi presupuesto" }).click();
  await expect(page).toHaveURL(/\/costo-de-vida#monthly-budget$/);
  await expect(page.getByRole("heading", { name: "Presupuesto mensual" })).toBeVisible();
});

test("compara dos presupuestos sin guardar sus gastos", async ({ page }) => {
  await page.goto("/costo-de-vida");
  await page.getByRole("checkbox", { name: "Comparar con otro presupuesto" }).check();
  const first = page.getByRole("group", { name: "Opción A" });
  const second = page.getByRole("group", { name: "Opción B" });
  await first.getByRole("spinbutton", { name: "Arriendo o cuota de vivienda" }).fill("1200000");
  await second.getByRole("spinbutton", { name: "Arriendo o cuota de vivienda" }).fill("900000");
  await second.getByRole("spinbutton", { name: "Transporte" }).fill("100000");
  const income = page.getByRole("spinbutton", { name: "Ingreso neto mensual (opcional)" });
  await income.fill("1100000");
  await expect(first).toContainText("Te faltan $ 100.000 COP al mes");
  await expect(second).toContainText("Te quedan $ 100.000 COP al mes");
  const exportLink = page.getByRole("link", { name: "Descargar presupuesto en CSV" });
  const exportHref = await exportLink.getAttribute("href");
  const csv = decodeURIComponent(exportHref?.split(",")[1] ?? "");
  expect(csv).toContain("Concepto (COP al mes);Opción A;Opción B");
  expect(csv).toContain("Saldo;-100000;100000");
  const downloadPromise = page.waitForEvent("download");
  await exportLink.click();
  expect((await downloadPromise).suggestedFilename()).toBe("presupuesto-mensual.csv");
  await expect(page.getByText("La opción B cuesta $ 200.000 COP menos al mes que la opción A.")).toBeVisible();
  await expect(page.getByText("Si los gastos se mantienen durante 12 meses, la opción B cuesta $ 2.400.000 COP menos al año que la opción A.")).toBeVisible();
  await page.getByText("Ver diferencias por gasto").click();
  await expect(page.getByText("$ 300.000 COP menos", { exact: true })).toBeVisible();
  await expect(page.getByText("$ 100.000 COP más", { exact: true })).toBeVisible();
  await page.reload();
  await expect(income).toHaveValue("");
  await expect(exportLink).toHaveCount(0);
  await expect(first.getByRole("spinbutton", { name: "Arriendo o cuota de vivienda" })).toHaveValue("");
  await expect(second).toHaveCount(0);
});

test("explica y conserva los importes inválidos hasta que se corrijan", async ({ page }) => {
  await page.goto("/costo-de-vida");
  const housing = page.getByRole("spinbutton", { name: "Arriendo o cuota de vivienda" });
  await housing.fill("1.5");
  await expect(housing).toHaveValue("1.5");
  await expect(housing).toHaveAttribute("aria-invalid", "true");
  await expect(housing).toHaveAttribute("aria-describedby", "budget-first-housing-error");
  await expect(page.getByRole("alert").filter({ hasText: "Corrige" })).toContainText("Corrige los valores marcados");
  await expect(page.getByRole("link", { name: "Descargar presupuesto en CSV" })).toHaveCount(0);

  await housing.fill("9007199254740992");
  await expect(housing).toHaveValue("9007199254740992");
  await expect(housing).toHaveAttribute("aria-invalid", "true");

  await housing.fill("1200");
  await expect(housing).toHaveAttribute("aria-invalid", "false");
  await expect(page.getByRole("status")).toContainText("$ 1.200 COP");
  await expect(page.getByRole("alert").filter({ hasText: "Corrige" })).toHaveCount(0);

  const income = page.getByRole("spinbutton", { name: "Ingreso neto mensual (opcional)" });
  await income.fill("-1");
  await expect(income).toHaveValue("-1");
  await expect(income).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByRole("link", { name: "Descargar presupuesto en CSV" })).toHaveCount(0);
});

test("calcula y exporta totales grandes sin perder precisión", async ({ page }) => {
  await page.goto("/costo-de-vida");
  await page.getByRole("checkbox", { name: "Comparar con otro presupuesto" }).check();
  const first = page.getByRole("group", { name: "Opción A" });
  const second = page.getByRole("group", { name: "Opción B" });
  await first.getByRole("spinbutton", { name: "Arriendo o cuota de vivienda" }).fill("9007199254740991");
  await first.getByRole("spinbutton", { name: "Alimentación" }).fill("9007199254740991");
  await second.getByRole("spinbutton", { name: "Arriendo o cuota de vivienda" }).fill("0");
  await page.getByRole("spinbutton", { name: "Ingreso neto mensual (opcional)" }).fill("9007199254740991");

  await expect(first).toContainText("$ 18.014.398.509.481.982 COP");
  await expect(first).toContainText("Te faltan $ 9.007.199.254.740.991 COP al mes");
  await expect(page.locator("p[role='status']")).toContainText("18.014.398.509.481.982 COP menos al mes");
  await expect(page.getByText("$ 216.172.782.113.783.784 COP", { exact: false })).toBeVisible();
  const exportLink = page.getByRole("link", { name: "Descargar presupuesto en CSV" });
  const csv = decodeURIComponent((await exportLink.getAttribute("href"))?.split(",")[1] ?? "");
  expect(csv).toContain("Total de gastos;18014398509481982;0");
  expect(csv).toContain("Saldo;-9007199254740991;9007199254740991");
});

test("estima y limpia un presupuesto mensual", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Costo de vida", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Costo de vida en Colombia" })).toBeVisible();
  const sections = page.getByRole("navigation", { name: "Secciones de costo de vida" });
  await sections.getByRole("link", { name: "Comparar el IPC por ciudad" }).press("Enter");
  await expect(page).toHaveURL(/\/costo-de-vida#precios$/);
  await expect(page.getByRole("region", { name: "Cómo cambiaron los precios por ciudad" })).toBeFocused();
  const ipc = page.getByRole("table", { name: "Variación anual del IPC por ciudad", exact: true });
  await expect(ipc.getByRole("row", { name: /Medellín/ }).getByRole("cell")).toHaveText(["7,11 %", "7,17 %", "+0,06"]);
  await expect(ipc.getByRole("row", { name: "Nacional", exact: false }).getByRole("cell")).toHaveText(["6,30 %", "6,62 %", "+0,32"]);
  await expect(ipc.getByRole("row", { name: /Medellín/ })).toContainText("7,17 %");
  await expect(ipc.getByRole("row", { name: /Bogotá/ })).toContainText("6,35 %");
  await expect(ipc.getByRole("row", { name: /Pereira/ })).toContainText("7,26 %");
  await expect(ipc.getByRole("row", { name: /Otras áreas urbanas/ })).toContainText("6,26 %");
  await page.getByRole("spinbutton", { name: "Arriendo o cuota de vivienda" }).fill("900000");
  await page.getByRole("spinbutton", { name: "Transporte" }).fill("100000");
  await expect(page.getByRole("status")).toContainText("$ 1.000.000 COP");
  await page.getByRole("button", { name: "Limpiar presupuesto" }).click();
  await expect(page.getByRole("status")).toContainText("$ 0 COP");
});

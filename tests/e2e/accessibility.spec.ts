import { expect, test } from "@playwright/test";
import { additionalCities } from "../../src/config/cities";
import { publicRoutes } from "../../src/lib/public-discovery";

const paths = [...publicRoutes, ...additionalCities.map(({ slug }) => `/ciudades/${slug}`)];

test("las páginas públicas cumplen la estructura accesible básica", async ({ page }) => {
  test.setTimeout(240_000);
  const failures: string[] = [];

  for (const path of paths) {
    await page.goto(path);
    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: "Saltar al contenido principal" });
    await expect(skipLink).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#contenido-principal")).toBeFocused();

    const report = await page.evaluate(() => {
      const problems: string[] = [];
      if (!document.documentElement.lang.startsWith("es")) problems.push("html sin lang en español");
      if (!document.title.trim()) problems.push("sin título");
      if (document.querySelectorAll("main").length !== 1) problems.push("no hay exactamente un main");
      if (document.querySelectorAll("h1").length !== 1) problems.push("no hay exactamente un h1");
      const skipTarget = document.getElementById("contenido-principal");
      if (!document.querySelector('a[href="#contenido-principal"]') || !skipTarget?.hasAttribute("tabindex")) {
        problems.push("enlace de salto sin destino enfocable");
      }
      for (const nav of document.querySelectorAll("nav")) {
        const labelledBy = nav.getAttribute("aria-labelledby");
        const hasLabel = Boolean(nav.getAttribute("aria-label")?.trim())
          || Boolean(labelledBy?.split(/\s+/).some((id) => document.getElementById(id)?.textContent?.trim()));
        if (!hasLabel) problems.push("nav sin nombre accesible");
      }
      for (const image of document.querySelectorAll("img:not([alt])")) problems.push(`img sin alt: ${image.getAttribute("src")}`);
      const ids = new Set<string>();
      for (const { id } of document.querySelectorAll<HTMLElement>("[id]")) {
        if (ids.has(id)) problems.push(`id duplicado: ${id}`);
        ids.add(id);
      }
      const named = (element: Element) => {
        if (element.getAttribute("aria-label")?.trim() || element.getAttribute("title")?.trim()) return true;
        const labelledBy = element.getAttribute("aria-labelledby");
        if (labelledBy?.split(/\s+/).some((id) => document.getElementById(id)?.textContent?.trim())) return true;
        if (element.textContent?.trim() || element.querySelector("img[alt]:not([alt=''])")) return true;
        return Boolean((element as HTMLInputElement).labels?.length);
      };
      for (const element of document.querySelectorAll("a[href], button, input:not([type=hidden]), select, textarea")) {
        if (!named(element)) problems.push(`sin nombre accesible: ${element.tagName.toLowerCase()} ${element.outerHTML.slice(0, 80)}`);
      }
      return problems;
    });
    failures.push(...report.map((problem) => `${path}: ${problem}`));
  }

  expect(failures).toEqual([]);
});

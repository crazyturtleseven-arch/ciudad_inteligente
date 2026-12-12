import { expect, it } from "vitest";
import { buildPublicCatalog } from "../../src/lib/public-catalog";
import { dynamic, GET } from "../../src/app/api/catalog/route";

it("describe los conjuntos públicos disponibles sin credenciales ni Neon", () => {
  const catalog = buildPublicCatalog();
  expect(catalog.credentialsRequired).toBe(false);
  expect(catalog.neonRequired).toBe(false);
  expect(catalog.datasets.map((item) => item.id)).toEqual([
    "population",
    "municipal-security",
    "medellin-noise",
    "transport",
    "amenities",
    "city-ipc",
    "aburra-noise",
    "aburra-air",
    "bogota-noise",
    "bogota-transit",
  ]);
  expect(catalog.datasets.find((item) => item.id === "population")?.records).toBe(21);
  expect(catalog.datasets.find((item) => item.id === "population")?.coverage)
    .toContain("no incluye límites de barrios ni veredas");
  expect(catalog.datasets.find((item) => item.id === "municipal-security")?.records).toBe(147);
  expect(catalog.datasets.find((item) => item.id === "medellin-noise")?.records).toBe(271);
  expect(catalog.datasets.find((item) => item.id === "transport")?.records).toBe(47);
  expect(catalog.datasets.find((item) => item.id === "amenities")?.records).toBe(474);
  expect(catalog.datasets.find((item) => item.id === "city-ipc")).toMatchObject({
    records: 24,
    sourcePeriod: "octubre de 2026 y noviembre de 2026",
    licenseUrl: null,
  });
  expect(catalog.datasets.find((item) => item.id === "medellin-noise")?.licenseUrl).toBeNull();
});

it("entrega el catálogo con caché pública compartida", async () => {
  expect(dynamic).toBe("force-static");
  const response = GET();
  expect(response.headers.get("Cache-Control")).toBe("public, max-age=300, s-maxage=86400");
  expect(await response.json()).toMatchObject({
    credentialsRequired: false,
    neonRequired: false,
  });
});

it("no lista CartografiaBase mientras su licencia vectorial siga sin confirmar", () => {
  const catalog = buildPublicCatalog();
  expect(catalog.datasets.some((item) =>
    item.sourceUrl.includes("/servidormapas/rest/services/ServiciosCiudad/CartografiaBase/"),
  )).toBe(false);
});

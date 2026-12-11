export function annualIpcDifference(current: number, previous: number) {
  return Math.round((current - previous) * 100) / 100;
}

// Anexo DANE «Variación anual del IPC en 2026, según ciudades», columnas Octubre y Noviembre.
export const cityInflation = {
  period: "noviembre de 2026",
  previousPeriod: "octubre de 2026",
  previousNational: 6.30,
  previousOtherUrbanAreas: 6.05,
  national: 6.62,
  otherUrbanAreas: 6.26,
  source: "https://www.dane.gov.co/files/operaciones/IPC/nov2026/anex-IPC-CiudadesAnuales-nov2026.xlsx",
  cities: [
    { slug: "armenia", name: "Armenia", annual: 7.83, previousAnnual: 7.29 },
    { slug: "barranquilla", name: "Barranquilla", annual: 6.39, previousAnnual: 6.02 },
    { slug: "bogota", name: "Bogotá", annual: 6.35, previousAnnual: 5.89 },
    { slug: "bucaramanga", name: "Bucaramanga", annual: 7.28, previousAnnual: 7.15 },
    { slug: "cali", name: "Cali", annual: 6.84, previousAnnual: 6.68 },
    { slug: "cartagena", name: "Cartagena", annual: 6.51, previousAnnual: 6.40 },
    { slug: "cucuta", name: "Cúcuta", annual: 6.42, previousAnnual: 6.28 },
    { slug: "florencia", name: "Florencia", annual: 6.85, previousAnnual: 6.32 },
    { slug: "ibague", name: "Ibagué", annual: 7.00, previousAnnual: 6.71 },
    { slug: "manizales", name: "Manizales", annual: 6.49, previousAnnual: 5.99 },
    { slug: "medellin", name: "Medellín", annual: 7.17, previousAnnual: 7.11 },
    { slug: "monteria", name: "Montería", annual: 6.00, previousAnnual: 5.57 },
    { slug: "neiva", name: "Neiva", annual: 6.48, previousAnnual: 6.34 },
    { slug: "pasto", name: "Pasto", annual: 5.50, previousAnnual: 5.34 },
    { slug: "pereira", name: "Pereira", annual: 7.26, previousAnnual: 6.82 },
    { slug: "popayan", name: "Popayán", annual: 6.62, previousAnnual: 6.38 },
    { slug: "riohacha", name: "Riohacha", annual: 5.16, previousAnnual: 4.93 },
    { slug: "santa-marta", name: "Santa Marta", annual: 7.48, previousAnnual: 6.88 },
    { slug: "sincelejo", name: "Sincelejo", annual: 6.27, previousAnnual: 5.94 },
    { slug: "tunja", name: "Tunja", annual: 6.67, previousAnnual: 6.12 },
    { slug: "valledupar", name: "Valledupar", annual: 5.18, previousAnnual: 4.02 },
    { slug: "villavicencio", name: "Villavicencio", annual: 6.92, previousAnnual: 6.77 },
  ],
};

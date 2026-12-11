import { annualIpcDifference, cityInflation } from "@/data/city-inflation";
import { csvDownload } from "@/lib/csv-download";

export const dynamic = "force-static";

export function GET() {
  const rows = [
    ...cityInflation.cities,
    { name: "Otras áreas urbanas (agrupadas)", annual: cityInflation.otherUrbanAreas, previousAnnual: cityInflation.previousOtherUrbanAreas },
    { name: "Nacional", annual: cityInflation.national, previousAnnual: cityInflation.previousNational },
  ];
  const lines = [`Área geográfica;Periodo;Variación anual del IPC (%);Variación anual del IPC en ${cityInflation.previousPeriod} (%);Diferencia (puntos porcentuales)`];
  for (const { name, annual, previousAnnual } of rows) {
    const safeName = name.replaceAll('"', '""');
    const percentage = annual.toFixed(2).replace(".", ",");
    const difference = annualIpcDifference(annual, previousAnnual).toFixed(2).replace(".", ",");
    lines.push(`"${safeName}";${cityInflation.period};${percentage};${previousAnnual.toFixed(2).replace(".", ",")};${difference}`);
  }

  return csvDownload("ipc-colombia.csv", lines);
}

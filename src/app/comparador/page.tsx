import Link from "next/link";
import { Suspense } from "react";
import { populationMetadata, sourceLicense, populationStartYear } from "@/config/map";
import { populationReference } from "@/data/population";
import { buildTerritoryFacts } from "@/services/territory-facts";
import amenities from "../../../public/datos/amenities-osm.json";
import transport from "../../../public/datos/transport-osm.json";
import type { AmenitySnapshot } from "@/config/amenities";
import type { TransportSnapshot } from "@/config/transport";
import { PopulationComparison, type PopulationOption } from "./population-comparison";

export const metadata = { title: "Comparar población en Medellín" };

const options: PopulationOption[] = populationReference.features.flatMap((feature) => {
  const { code, name, kind, projections } = feature.properties;
  if (!projections || (kind !== "comuna" && kind !== "corregimiento")) return [];
  const facts = buildTerritoryFacts(feature, populationStartYear, transport as TransportSnapshot, amenities as AmenitySnapshot);
  return [{
    code, name, kind, projections,
    transportPoints: facts.transport.total,
    libraries: facts.amenities?.byKind.library.length ?? 0,
    parks: facts.amenities?.byKind.park.length ?? 0,
  }];
});

export default function ComparisonPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-7">
      <nav aria-label="Navegación" className="flex gap-4 text-sm font-medium text-emerald-900">
        <Link href="/" className="underline underline-offset-4">Inicio</Link>
        <Link href="/mapa" className="underline underline-offset-4">Mapa</Link>
      </nav>
      <h1 className="mb-2 mt-4 font-editorial text-4xl tracking-tight text-emerald-950 sm:text-5xl">Comparar población</h1>
      <p className="mb-6 max-w-prose text-sm text-stone-700">
        Elige dos o tres comunas o corregimientos de Medellín y un año de la serie DANE–Medellín de 2020.
      </p>
      <Suspense fallback={<p role="status" className="mt-4 text-sm text-stone-700">Cargando comparación…</p>}>
        <PopulationComparison options={options}
          transportDate={transport.sourceTimestamp.slice(0, 10)}
          amenitiesDate={amenities.sourceTimestamp.slice(0, 10)} />
      </Suspense>
      <p className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-sm text-stone-700">
        <a className="underline underline-offset-4" href={populationMetadata}>Fuente oficial de las proyecciones</a>
        <a className="underline underline-offset-4" href={sourceLicense}>Licencia CC BY-SA 4.0</a>
      </p>
    </main>
  );
}

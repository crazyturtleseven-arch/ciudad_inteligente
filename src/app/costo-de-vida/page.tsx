import Link from "next/link";
import { annualIpcDifference, cityInflation } from "@/data/city-inflation";
import { additionalCities } from "@/config/cities";
import { MonthlyBudget } from "./monthly-budget";

export const metadata = { title: "Costo de vida y precios en Colombia" };
export const dynamic = "force-static";
const decimal = new Intl.NumberFormat("es-CO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const signedDecimal = new Intl.NumberFormat("es-CO", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: "exceptZero",
});
const cityMapSlugs = new Set<string>(additionalCities.map(({ slug }) => slug));

function annualChange(current: number, previous: number) {
  return signedDecimal.format(annualIpcDifference(current, previous));
}

export default function CostOfLivingPage() {
  return (
    <main className="mx-auto max-w-5xl px-5 py-8 sm:px-9">
      <Link href="/" className="text-sm font-semibold text-emerald-950 underline underline-offset-4">Volver al mapa</Link>
      <h1 className="mt-4 font-editorial text-4xl tracking-tight text-emerald-950 sm:text-5xl">Costo de vida en Colombia</h1>
      <p className="mt-3 max-w-prose text-stone-700">Estima tu presupuesto mensual con tus propios gastos o con los precios que encuentres al buscar vivienda.</p>
      <nav aria-label="Secciones de costo de vida" className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold text-emerald-950">
        <a href="#monthly-budget" className="underline underline-offset-4">Calcular presupuesto</a>
        <a href="#precios" className="underline underline-offset-4">Comparar el IPC por ciudad</a>
        <a href="#budget-sources" className="underline underline-offset-4">Ver referencias de Medellín</a>
      </nav>
      <MonthlyBudget />
      <section id="precios" tabIndex={-1} aria-labelledby="city-prices" className="mt-8 scroll-mt-4 border-t border-stone-300 pt-5">
        <h2 id="city-prices" className="font-editorial text-2xl text-emerald-950">Cómo cambiaron los precios por ciudad</h2>
        <p className="mt-2 max-w-prose text-sm text-stone-700">
          El IPC muestra cuánto cambiaron los precios de la canasta del DANE frente al mismo mes del año anterior. Para comparar cuánto cuesta vivir en dos ciudades, usa precios de arriendo y otros gastos de cada lugar.
        </p>
        <p className="mt-2 max-w-prose text-sm text-stone-700">
          La diferencia en puntos porcentuales (p. p.) compara las dos tasas anuales.
        </p>
        <table className="mt-3 w-full max-w-xl text-sm">
          <caption className="py-2 text-left font-semibold text-emerald-950">Variación anual del IPC por ciudad</caption>
          <thead className="border-b border-stone-300">
            <tr>
              <th scope="col" className="py-2 text-left">Ciudad</th>
              <th scope="col" className="py-2 text-right">{cityInflation.previousPeriod}</th>
              <th scope="col" className="py-2 text-right">{cityInflation.period}</th>
              <th scope="col" className="py-2 pl-2 text-right">Diferencia (p. p.)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200">
            {cityInflation.cities.map(({ slug, name, annual, previousAnnual }) => (
              <tr key={slug} id={`ipc-${slug}`} className="scroll-mt-4 target:bg-emerald-50">
                <th scope="row" className="py-2 text-left font-medium">
                  {cityMapSlugs.has(slug) ? <Link href={`/ciudades/${slug}`} prefetch={false} className="underline underline-offset-4">{name}</Link> : name}
                </th>
                <td className="py-2 text-right tabular-nums">{decimal.format(previousAnnual)} %</td>
                <td className="py-2 text-right tabular-nums">{decimal.format(annual)} %</td>
                <td className="py-2 pl-2 text-right tabular-nums">{annualChange(annual, previousAnnual)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t border-stone-300">
            <tr>
              <th scope="row" className="py-2 text-left font-medium">Otras áreas urbanas (agrupadas)</th>
              <td className="py-2 text-right tabular-nums">{decimal.format(cityInflation.previousOtherUrbanAreas)} %</td>
              <td className="py-2 text-right tabular-nums">{decimal.format(cityInflation.otherUrbanAreas)} %</td>
              <td className="py-2 pl-2 text-right tabular-nums">{annualChange(cityInflation.otherUrbanAreas, cityInflation.previousOtherUrbanAreas)}</td>
            </tr>
            <tr>
              <th scope="row" className="py-2 text-left">Nacional</th>
              <td className="py-2 text-right font-semibold tabular-nums">{decimal.format(cityInflation.previousNational)} %</td>
              <td className="py-2 text-right font-semibold tabular-nums">{decimal.format(cityInflation.national)} %</td>
              <td className="py-2 pl-2 text-right font-semibold tabular-nums">{annualChange(cityInflation.national, cityInflation.previousNational)}</td>
            </tr>
          </tfoot>
        </table>
        <a className="mt-2 inline-block text-sm font-medium underline underline-offset-4" href={cityInflation.source}>Anexo oficial del DANE</a>
        <a className="ml-4 mt-2 inline-block text-sm font-medium underline underline-offset-4" href="/costo-de-vida/ipc.csv" download>Descargar tabla del IPC en CSV</a>
      </section>
      <section aria-labelledby="budget-sources" className="mt-8 border-t border-stone-300 pt-5">
        <h2 id="budget-sources" tabIndex={-1} className="scroll-mt-4 font-editorial text-2xl text-emerald-950">Referencias para tu presupuesto en Medellín</h2>
        <ul className="mt-3 space-y-3 text-sm text-stone-700">
          <li>La tarifa de transporte depende del recorrido y de tu perfil Cívica.{" "}
            <a className="underline underline-offset-4" href="https://civica.metrodemedellin.gov.co/que-es-civica/tarifas/">Tarifas del Metro de Medellín</a>.</li>
          <li>El Observatorio ofrece mapas históricos de arriendo y venta para consultar cómo se distribuían las ofertas.{" "}
            <a className="underline underline-offset-4" href="https://www.medellin.gov.co/es/secretaria-gestion-y-control-territorial/oime/">Observatorio Inmobiliario</a>.</li>
        </ul>
      </section>
    </main>
  );
}

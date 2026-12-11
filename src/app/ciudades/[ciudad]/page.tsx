import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { additionalCities } from "@/config/cities";
import { annualIpcDifference, cityInflation } from "@/data/city-inflation";
import { urbanNoiseExposure } from "@/data/aburra-noise-2022";
import { aburraNoiseReportUrl, bogotaNoiseAnchor } from "@/config/noise";
import { bogotaTransitSource } from "@/config/bogota-transit";
import bogotaStations from "../../../../public/datos/bogota-transmilenio.json";
import { airQualityReportUrl, airQualityObservations } from "@/data/aburra-air-2025";
import { CityMapPanel } from "../city-map-panel";

type CityPageProps = { params: Promise<{ ciudad: string }> };
const ipcDecimal = new Intl.NumberFormat("es-CO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const dynamicParams = false;
export const dynamic = "force-static";

export function generateStaticParams() {
  return additionalCities.map(({ slug }) => ({ ciudad: slug }));
}

export async function generateMetadata({ params }: CityPageProps) {
  const { ciudad } = await params;
  const city = additionalCities.find(({ slug }) => slug === ciudad);
  return city ? { title: `Mapa de ${city.name}` } : {};
}

export default async function CityPage({ params }: CityPageProps) {
  const { ciudad } = await params;
  const city = additionalCities.find(({ slug }) => slug === ciudad);
  if (!city) notFound();
  const air = airQualityObservations[city.slug];
  const noise = Object.entries(urbanNoiseExposure).find(([slug]) => slug === city.slug)?.[1];
  const inflation = cityInflation.cities.find(({ slug }) => slug === city.slug);
  const nationalGap = inflation ? annualIpcDifference(inflation.annual, cityInflation.national) : 0;
  const periodChange = inflation ? annualIpcDifference(inflation.annual, inflation.previousAnnual) : 0;
  const annualPercent = inflation && new Intl.NumberFormat("es-CO", {
    style: "percent",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(inflation.annual / 100);

  return (
    <main className="mx-auto max-w-6xl px-5 py-8 sm:px-9">
      <Link href="/ciudades" className="text-sm font-semibold text-emerald-950 underline underline-offset-4">Ciudades de Colombia</Link>
      <h1 className="mt-4 font-editorial text-4xl tracking-tight text-emerald-950 sm:text-5xl">Mapa de {city.name}</h1>
      <nav aria-label="Indicadores de la ciudad" className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold text-emerald-950">
        {city.slug === "bogota" && <a href={`#${bogotaNoiseAnchor}`} className="underline underline-offset-4">Ruido por punto</a>}
        {noise && <a href="#local-noise" className="underline underline-offset-4">Ruido ambiental</a>}
        {inflation && <a href="#local-prices" className="underline underline-offset-4">Precios y presupuesto</a>}
        {air && <a href="#local-air" className="underline underline-offset-4">Calidad del aire</a>}
        <a href="#city-coverage" className="underline underline-offset-4">Datos disponibles</a>
      </nav>
      <div id={city.slug === "bogota" ? bogotaNoiseAnchor : undefined} tabIndex={city.slug === "bogota" ? -1 : undefined} className="scroll-mt-4">
        <Suspense fallback={<p className="mt-6 h-[55vh] min-h-80 rounded-2xl bg-stone-200 p-4 text-sm">Cargando mapa…</p>}>
          <CityMapPanel name={city.name} center={city.center} noiseEnabled={city.slug === "bogota"} stationCount={city.slug === "bogota" ? bogotaStations.length : undefined} />
        </Suspense>
      </div>
      {noise && (
        <section aria-labelledby="local-noise" className="mt-5 border-t border-stone-300 pt-4">
          <h2 id="local-noise" tabIndex={-1} className="scroll-mt-4 font-editorial text-2xl text-emerald-950">Exposición al ruido en 2022</h2>
          <p className="mt-2 text-sm text-stone-800">Porcentaje estimado de habitantes de la cabecera urbana expuestos por encima del valor de referencia de cada periodo.</p>
          <ul className="mt-2 space-y-1 text-sm text-stone-800">
            <li>Día · <strong>{noise.daytime} %</strong> por encima de 65 dB(A)</li>
            <li>Noche · <strong>{noise.nighttime} %</strong> por encima de 55 dB(A)</li>
          </ul>
          <a href={aburraNoiseReportUrl} className="mt-2 inline-block text-sm font-semibold underline underline-offset-4">Informe del Área Metropolitana · tabla 3</a>
          <Link href="/ruido#municipios" prefetch={false} className="mt-2 block w-fit text-sm font-semibold underline underline-offset-4">Comparar municipios del Valle de Aburrá</Link>
        </section>
      )}
      {inflation && (
        <section aria-labelledby="local-prices" className="mt-5 border-t border-stone-300 pt-4">
          <h2 id="local-prices" tabIndex={-1} className="scroll-mt-4 font-editorial text-2xl text-emerald-950">Precios y presupuesto</h2>
          <p className="mt-2 text-sm text-stone-800">
            <strong className="tabular-nums">{annualPercent}</strong> de variación anual del IPC en {city.name} · {cityInflation.period}.
          </p>
          <p className="mt-1 text-sm text-stone-800">
            IPC nacional del mismo periodo: <strong className="tabular-nums">{ipcDecimal.format(cityInflation.national)} %</strong>.{" "}
            {nationalGap === 0 ? "La variación coincide con la nacional." :
              `La variación de la ciudad fue ${ipcDecimal.format(Math.abs(nationalGap))} puntos porcentuales ${nationalGap > 0 ? "mayor" : "menor"}.`}
          </p>
          <p className="mt-1 text-sm text-stone-600">El DANE compara los precios de su canasta con los del mismo mes del año anterior.</p>
          <p className="mt-1 text-sm text-stone-800">
            En {cityInflation.previousPeriod}, la variación anual en {city.name} fue de <strong className="tabular-nums">{ipcDecimal.format(inflation.previousAnnual)} %</strong>.
            {" "}{periodChange === 0 ? "La tasa anual se mantuvo entre ambos cortes." :
              `Entre ambos cortes, la tasa anual ${periodChange > 0 ? "subió" : "bajó"} ${ipcDecimal.format(Math.abs(periodChange))} puntos porcentuales.`}
          </p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm font-medium text-emerald-950">
            <Link href="/costo-de-vida#monthly-budget" prefetch={false} className="underline underline-offset-4">Calcular mi presupuesto</Link>
            <Link href={`/costo-de-vida#ipc-${city.slug}`} prefetch={false} className="underline underline-offset-4">Comparar el IPC de otras ciudades</Link>
          </div>
        </section>
      )}
      {air && (
        <section aria-labelledby="local-air" className="mt-5 border-t border-stone-300 pt-4">
          <h2 id="local-air" tabIndex={-1} className="scroll-mt-4 font-editorial text-2xl text-emerald-950">Calidad del aire en 2025</h2>
          <p className="mt-2 max-w-prose text-sm text-stone-800">{air}</p>
          <p className="mt-1 text-sm text-stone-600">PM2,5 son partículas finas. La comparación corresponde a estaciones de monitoreo.</p>
          <a href={airQualityReportUrl} className="mt-2 inline-block text-sm font-semibold underline underline-offset-4">Informe anual 2025 del Área Metropolitana · figura 70</a>
        </section>
      )}
      <section aria-labelledby="city-coverage" className="mt-5">
        <h2 id="city-coverage" tabIndex={-1} className="scroll-mt-4 font-editorial text-2xl text-emerald-950">Datos disponibles</h2>
        <ul className="mt-2 space-y-1 text-sm text-stone-700">
          <li>Ruido ambiental: {city.slug === "bogota"
            ? "consulta un punto en el mapa y elige horario diurno o nocturno."
            : noise ? "consulta la estimación para la cabecera urbana y los mapas oficiales."
              : "pendiente de incorporar para esta ciudad."}</li>
          <li>Seguridad por barrio: pendiente de incorporar para esta ciudad.</li>
          {inflation && <li>Precios: variación del IPC a escala de ciudad.</li>}
          {air && <li>Calidad del aire: referencias de las estaciones de monitoreo.</li>}
        </ul>
        <a href={city.dataUrl} className="mt-2 inline-block text-sm font-semibold text-emerald-950 underline underline-offset-4">
          {city.slug === "envigado" ? "Visor geográfico de Envigado" : "Datos abiertos de " + city.name}
        </a>
        {noise && <p className="mt-2 text-sm text-stone-700">
          <a className="underline underline-offset-4" href="https://www.metropol.gov.co/area-metropolitana/Pages/Aire/Acciones-%20por-el-territorio/Mapas_de_ruido.aspx">Mapas de ruido de 2022 del Área Metropolitana</a>.
        </p>}
        {city.slug === "bogota" && (
          <p className="mt-2 text-sm text-stone-700">
            Estaciones existentes y operativas según el registro, incluidas las que tienen obras.{" "}
            <a className="underline underline-offset-4" href={bogotaTransitSource.url}>Fuente de la capa · TransMilenio S.A.</a>{" "}
            (<a className="underline underline-offset-4" href={bogotaTransitSource.license}>CC BY 4.0</a>). Fecha del dato en el catálogo:{" "}
            <time dateTime={bogotaTransitSource.date}>{new Intl.DateTimeFormat("es-CO", { dateStyle: "long", timeZone: "UTC" }).format(new Date(bogotaTransitSource.date))}</time>.
            Consulta el operador para confirmar cierres y horarios.
          </p>
        )}
      </section>
    </main>
  );
}

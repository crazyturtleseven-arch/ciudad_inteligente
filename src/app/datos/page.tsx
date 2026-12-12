import Link from "next/link";
import { bogotaNoiseAnchor } from "@/config/noise";
import { buildPublicCatalog, type PublicCatalogItem } from "@/lib/public-catalog";

export const dynamic = "force-static";
export const metadata = { title: "Fuentes y conjuntos de datos" };
const downloads: Partial<Record<PublicCatalogItem["id"], string>> = {
  "city-ipc": "/costo-de-vida/ipc.csv",
  "aburra-noise": "/ruido/municipios.csv",
};

const consultations = {
  population: [{ href: "/comparador", label: "Comparar población" }],
  "municipal-security": [{ href: "/seguridad", label: "Consultar cifras de seguridad" }],
  "medellin-noise": [{ href: "/ruido", label: "Consultar el ruido por barrio" }],
  transport: [{ href: "/mapa", label: "Abrir el mapa de Medellín" }],
  amenities: [{ href: "/mapa", label: "Abrir el mapa de Medellín" }],
  "city-ipc": [{ href: "/costo-de-vida#precios", label: "Consultar el IPC por ciudad" }],
  "aburra-noise": [{ href: "/ruido#municipios", label: "Comparar el ruido por municipio" }],
  "aburra-air": [
    { href: "/ciudades/envigado#local-air", label: "Consultar el aire en Envigado" },
    { href: "/ciudades/itagui#local-air", label: "Consultar el aire en Itagüí" },
  ],
  "bogota-noise": [{ href: `/ciudades/bogota#${bogotaNoiseAnchor}`, label: "Consultar el mapa de ruido de Bogotá" }],
  "bogota-transit": [{ href: "/ciudades/bogota", label: "Consultar estaciones en el mapa de Bogotá" }],
} satisfies Record<PublicCatalogItem["id"], { href: string; label: string }[]>;

const numberFormatter = new Intl.NumberFormat("es-CO");
const dateFormatter = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "medium",
  timeZone: "UTC",
});

function formatSourceDate(timestamp: string | null) {
  if (!timestamp) return "Sin fecha de corte disponible";
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? "Fecha no disponible" : dateFormatter.format(date);
}

function getLicenseName(licenseUrl: string) {
  if (licenseUrl === "https://creativecommons.org/licenses/by/4.0/") return "CC BY 4.0";
  if (licenseUrl === "https://creativecommons.org/licenses/by-sa/4.0/") return "CC BY-SA 4.0";
  if (licenseUrl === "https://opendatacommons.org/licenses/odbl/1-0/") return "ODbL 1.0";
  return "Consultar licencia";
}

export default function DataCatalogPage() {
  const catalog = buildPublicCatalog();

  return (
    <main className="mx-auto max-w-5xl px-5 py-8 sm:px-9">
      <Link href="/" className="text-sm font-semibold text-emerald-950 underline underline-offset-4">
        Volver al mapa
      </Link>
      <h1 className="mt-4 font-editorial text-4xl tracking-tight text-emerald-950 sm:text-5xl">
        Fuentes y conjuntos de datos
      </h1>
      <p className="mt-3 max-w-prose text-stone-700">
        Revisa el origen, la cobertura, el corte y la licencia de los conjuntos que respaldan las consultas públicas.
      </p>
      <p className="mt-2 max-w-prose text-sm text-stone-700">
        Esta página se genera con datos locales incluidos en la aplicación. No requiere cuenta, credenciales ni conexión a Neon.
      </p>
      <ul className="mt-7 divide-y divide-stone-300 border-y border-stone-300">
        {catalog.datasets.map((dataset) => (
          <li key={dataset.id} className="py-5">
            <article aria-labelledby={`dataset-${dataset.id}`}>
              <h2 id={`dataset-${dataset.id}`} className="font-editorial text-2xl text-emerald-950">
                {dataset.name}
              </h2>
              <p className="mt-1 text-sm text-stone-700">{dataset.coverage}</p>
              <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                <div>
                  <dt className="font-semibold text-emerald-950">Registros</dt>
                  <dd>{numberFormatter.format(dataset.records)}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-emerald-950">{dataset.sourcePeriod ? "Periodo" : "Fecha de corte"}</dt>
                  <dd>{dataset.sourcePeriod ?? formatSourceDate(dataset.sourceTimestamp)}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-emerald-950">Licencia</dt>
                  <dd>
                    {dataset.licenseUrl ? (
                      <a href={dataset.licenseUrl} target="_blank" rel="noreferrer"
                        aria-label={`Licencia ${getLicenseName(dataset.licenseUrl)} de ${dataset.name}; abre en una pestaña nueva`}
                        className="underline underline-offset-4">
                        {getLicenseName(dataset.licenseUrl)}
                      </a>
                    ) : (
                      <span>No verificada para este conjunto</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-emerald-950">Fuente</dt>
                  <dd>
                    <a href={dataset.sourceUrl} target="_blank" rel="noreferrer"
                      aria-label={`Abrir fuente de ${dataset.name} en una pestaña nueva`}
                      className="underline underline-offset-4">
                      Abrir fuente oficial o atribución
                    </a>
                  </dd>
                </div>
              </dl>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold text-emerald-950">
                {consultations[dataset.id].map(({ href, label }) => (
                  <Link key={href} href={href} prefetch={false} aria-label={`${label}: ${dataset.name}`}
                    className="underline underline-offset-4">{label}</Link>
                ))}
                {downloads[dataset.id] && (
                  <a href={downloads[dataset.id]} download aria-label={`Descargar CSV de ${dataset.name}`}
                    className="underline underline-offset-4">Descargar CSV</a>
                )}
              </div>
            </article>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-sm text-stone-700">
        <a href="/api/catalog" className="font-semibold text-emerald-950 underline underline-offset-4">
          Descargar el inventario en JSON
        </a>
      </p>
    </main>
  );
}

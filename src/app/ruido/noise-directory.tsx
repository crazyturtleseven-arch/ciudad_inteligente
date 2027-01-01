"use client";

import { useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CopyPageLink } from "@/components/copy-page-link";
import { normalizeTerritoryName } from "@/config/map";
import { noiseReportUrl } from "@/config/noise";
import noise from "@/data/medellin-noise-2022.json";

const level = new Intl.NumberFormat("es-CO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ordered = noise.filter(({ name }) => name !== "Total").sort((a, b) => a.name.localeCompare(b.name, "es-CO"));
const searchableRows = ordered.map((row) => ({ row, normalizedName: normalizeTerritoryName(row.name) }));
const repeatedNames = new Set(ordered.filter((row, index) => row.name === ordered[index - 1]?.name).map(({ name }) => name));
type NoiseRow = (typeof noise)[number];

function rowKey({ name, page }: NoiseRow) {
  return name + ":" + page;
}

const rowsByKey = new Map(ordered.map((row) => [rowKey(row), row]));
const pageSize = 20;

function showLevel(value: number) {
  return value > 0 ? level.format(value) : "Sin dato";
}

function readingName({ name, page }: NoiseRow) {
  return repeatedNames.has(name) ? name + " · PDF pág. " + page : name;
}

function showDifference(first: NoiseRow, second: NoiseRow, period: "day" | "night") {
  if (first[period] <= 0 || second[period] <= 0) return "Sin datos suficientes";
  const difference = first[period] - second[period];
  if (difference === 0) return "Misma lectura";
  const higher = difference > 0 ? first : second;
  return level.format(Math.abs(difference)) + " dB(A) más en " + readingName(higher);
}

function comparisonCsv(rows: NoiseRow[]) {
  const lines = ["Barrio;Año;Día (dB(A));Noche (dB(A));Fuente"];
  for (const { name, day, night, page } of rows) {
    lines.push([
      '"' + name.replaceAll('"', '""') + '"',
      "2022",
      day > 0 ? level.format(day) : "",
      night > 0 ? level.format(night) : "",
      noiseReportUrl + "#page=" + page,
    ].join(";"));
  }
  return "data:text/csv;charset=utf-8," + encodeURIComponent("\uFEFF" + lines.join("\r\n") + "\r\n");
}

export function NoiseDirectory() {
  const searchInput = useRef<HTMLInputElement>(null);
  const comparisonTitle = useRef<HTMLHeadingElement>(null);
  const [query, setQuery] = useState("");
  const [pageIndex, setPageIndex] = useState(0);
  const params = useSearchParams();
  const comparison = [...new Set([params.get("barrio1"), params.get("barrio2")])].flatMap((key) => {
    const row = key && rowsByKey.get(key);
    return row ? [row] : [];
  });
  const search = normalizeTerritoryName(query.trim());
  const rows = search ? searchableRows.filter(({ normalizedName }) => normalizedName.includes(search)).map(({ row }) => row) : ordered;
  const offset = pageIndex * pageSize;
  const visibleRows = rows.slice(offset, offset + pageSize);
  const pageCount = Math.ceil(rows.length / pageSize);

  function updateComparison(next: NoiseRow[]) {
    const url = new URL(window.location.href);
    for (const [index, param] of ["barrio1", "barrio2"].entries()) {
      const row = next[index];
      if (row) url.searchParams.set(param, rowKey(row));
      else url.searchParams.delete(param);
    }
    window.history.replaceState(null, "", url);
  }

  return (
    <section aria-label="Indicadores por barrio" className="mt-6 rounded-2xl border border-stone-200 bg-white p-4 sm:p-6">
      {comparison.length > 0 && (
        <section aria-labelledby="noise-comparison-title" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 sm:p-4">
          <h2 ref={comparisonTitle} id="noise-comparison-title" tabIndex={-1} className="font-semibold text-emerald-950">Comparación de ruido</h2>
          {comparison.length === 1 && <p className="mt-1 text-sm text-stone-700">Busca y agrega otro barrio para comparar.</p>}
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {comparison.map((row) => (
              <div key={rowKey(row)} className="rounded-lg bg-white p-3 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <a className="font-semibold underline underline-offset-2" href={noiseReportUrl + "#page=" + row.page}>
                    {readingName(row)}
                  </a>
                  <button type="button" className="text-xs underline" aria-label={"Quitar " + row.name + " de la comparación"}
                    onClick={() => {
                      updateComparison(comparison.filter((item) => rowKey(item) !== rowKey(row)));
                      searchInput.current?.focus();
                    }}>Quitar</button>
                </div>
                <dl className="mt-2 grid grid-cols-2 gap-2">
                  <div><dt>Día</dt><dd className="font-semibold">{showLevel(row.day)}{row.day > 0 && " dB(A)"}</dd></div>
                  <div><dt>Noche</dt><dd className="font-semibold">{showLevel(row.night)}{row.night > 0 && " dB(A)"}</dd></div>
                </dl>
              </div>
            ))}
          </div>
          {comparison.length === 2 && (
            <div className="mt-3 space-y-2 text-sm">
              <p className="font-medium">Diferencia entre las lecturas</p>
              <dl aria-label="Diferencia entre las lecturas" className="grid grid-cols-2 gap-2">
                <div><dt>Día</dt><dd>{showDifference(comparison[0], comparison[1], "day")}</dd></div>
                <div><dt>Noche</dt><dd>{showDifference(comparison[0], comparison[1], "night")}</dd></div>
              </dl>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <CopyPageLink key={JSON.stringify(comparison.map(rowKey))} label="Copiar enlace de la comparación de ruido" />
                <a href={comparisonCsv(comparison)} download="comparacion-ruido-medellin-2022.csv"
                  className="font-medium underline underline-offset-4">Descargar comparación de barrios en CSV</a>
              </div>
            </div>
          )}
        </section>
      )}
      <label htmlFor="noise-neighborhood" className="block text-sm font-semibold text-emerald-950">Buscar barrio</label>
      <div className="mt-2 flex max-w-lg items-center gap-2">
        <input ref={searchInput} id="noise-neighborhood" type="search" value={query} onChange={(event) => {
          setQuery(event.target.value);
          setPageIndex(0);
        }}
          placeholder="Ej. Carlos E. Restrepo" className="min-w-0 flex-1 rounded-lg border border-stone-300 px-3 py-2 text-base" />
        {query && (
          <button type="button" aria-label="Limpiar búsqueda de barrios" onClick={() => {
            setQuery("");
            setPageIndex(0);
            searchInput.current?.focus();
          }}
            className="shrink-0 rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium text-emerald-950 hover:bg-stone-50">
            Limpiar
          </button>
        )}
      </div>
      <p role="status" className="mt-2 text-sm text-stone-600">
        {rows.length === 0 ? "No hay coincidencias en el estudio." : rows.length === 1 ? "1 registro" :
          `Registros ${offset + 1} a ${offset + visibleRows.length} de ${rows.length}`}
      </p>
      {rows.length > pageSize && (
        <nav aria-label="Páginas de resultados de ruido" className="mt-2 flex gap-2 text-sm">
          <button type="button" disabled={pageIndex === 0} aria-controls="noise-results" onClick={() => setPageIndex(pageIndex - 1)}
            className="rounded-md border border-stone-300 px-3 py-2 disabled:text-stone-500">Anterior</button>
          <span role="status" aria-live="polite" className="self-center tabular-nums text-stone-600">Página {pageIndex + 1} de {pageCount}</span>
          <button type="button" disabled={offset + pageSize >= rows.length} aria-controls="noise-results" onClick={() => setPageIndex(pageIndex + 1)}
            className="rounded-md border border-stone-300 px-3 py-2 disabled:text-stone-500">Siguiente</button>
        </nav>
      )}
      {rows.length > 0 && (
        <div id="noise-results" key={pageIndex} className="mt-3 max-h-[29rem] overflow-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">Indicadores de ruido de día y noche por barrio</caption>
            <thead className="sticky top-0 bg-white text-emerald-950">
              <tr>
                <th scope="col" className="py-2 text-left">Barrio</th>
                <th scope="col" className="px-2 py-2 text-right">Día <span className="block text-xs font-normal">dB(A)</span></th>
                <th scope="col" className="px-2 py-2 text-right">Noche <span className="block text-xs font-normal">dB(A)</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {visibleRows.map((row) => {
                const { name, day, night, page } = row;
                const selected = comparison.some((item) => rowKey(item) === rowKey(row));
                return <tr key={rowKey(row)}>
                  <th scope="row" className="py-2 text-left font-medium">
                    <a className="underline decoration-stone-300 underline-offset-2" href={noiseReportUrl + "#page=" + page}>
                      {name}{repeatedNames.has(name) && <span className="ml-1 text-xs text-stone-600">· PDF pág. {page}</span>}
                    </a>
                    <button type="button" disabled={selected || comparison.length === 2}
                      aria-label={"Agregar " + name + (repeatedNames.has(name) ? " (PDF pág. " + page + ")" : "") + " a la comparación"}
                      className="mt-1 block text-xs font-normal text-emerald-800 underline disabled:text-stone-600 disabled:no-underline"
                      onClick={() => {
                        const next = [...comparison, row];
                        updateComparison(next);
                        if (next.length === 1) searchInput.current?.focus();
                        else comparisonTitle.current?.focus();
                      }}>{selected ? "En comparación" : "Comparar"}</button>
                  </th>
                  <td className="px-2 py-2 text-right tabular-nums">{showLevel(day)}</td>
                  <td className="px-2 py-2 text-right tabular-nums">{showLevel(night)}</td>
                </tr>;
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type Ref } from "react";
import { useSearchParams } from "next/navigation";
import { CopyPageLink } from "@/components/copy-page-link";
import { formatColombianNumber } from "@/config/project";
import { populationEndYear, populationMetadata, populationProjection, populationStartYear } from "@/config/map";
import { transportSource } from "@/config/transport";
import { resolveComparisonSelection } from "@/lib/comparison-selection";

export interface PopulationOption {
  code: string;
  name: string;
  kind: "comuna" | "corregimiento";
  projections: number[];
  transportPoints: number;
  libraries: number;
  parks: number;
}

const mappedIndicators = [
  { key: "transportPoints", label: "Puntos de metro, tranvía y cable" },
  { key: "libraries", label: "Bibliotecas con nombre" },
  { key: "parks", label: "Parques con nombre" },
] as const;

function annualPopulationChange(projections: number[], year: number) {
  const current = populationProjection(projections, year);
  const previous = populationProjection(projections, year - 1);
  if (current === undefined || previous === undefined) return undefined;
  const difference = current - previous;
  return { difference, ratio: previous > 0 ? difference / previous : undefined };
}

const annualChangeLabel = "Variación frente al año anterior";
const annualPercentLabel = "Variación porcentual frente al año anterior (%)";
const signedNumber = new Intl.NumberFormat("es-CO", { signDisplay: "exceptZero" });
const rateNumber = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 });
const signedPercent = new Intl.NumberFormat("es-CO", { style: "percent", signDisplay: "exceptZero", maximumFractionDigits: 2 });

function csvPercent(ratio: number | undefined) {
  return ratio === undefined ? "" : (ratio * 100).toFixed(2);
}

function perTenThousand(count: number, population: number | undefined) {
  return population !== undefined && population > 0 ? count * 10_000 / population : undefined;
}

function comparisonCsv(zones: PopulationOption[], year: number, transportDate: string, amenitiesDate: string) {
  const rows = [
    ["Tipo de zona", "Código", "Zona", "Indicador", "Valor", "Año de proyección", "Fecha de corte", "Fuente"],
    ...zones.flatMap((zone) => {
      const territory = [zone.kind, zone.code, zone.name];
      const change = annualPopulationChange(zone.projections, year);
      const population = populationProjection(zone.projections, year);
      return [
        [...territory, "Habitantes proyectados", population ?? "", year, "", populationMetadata],
        [...territory, annualChangeLabel, change?.difference ?? "", year, "", populationMetadata],
        [...territory, annualPercentLabel, csvPercent(change?.ratio), year, "", populationMetadata],
        ...mappedIndicators.flatMap(({ key, label }) => {
          const date = key === "transportPoints" ? transportDate : amenitiesDate;
          const rate = perTenThousand(zone[key], population);
          return [
            [...territory, label, zone[key], "", date, transportSource.copyright],
            [...territory, label + " por cada 10.000 habitantes", rate?.toFixed(2) ?? "", year, date, transportSource.copyright],
          ];
        }),
      ];
    }),
  ];
  return csvDownloadUrl(rows);
}

function csvDownloadUrl(rows: (string | number)[][]) {
  const csv = rows.map((row) => row.map((value) => '"' + String(value).replaceAll('"', '""') + '"').join(",")).join("\r\n");
  return "data:text/csv;charset=utf-8," + encodeURIComponent("\uFEFF" + csv + "\r\n");
}

const years = Array.from({ length: populationEndYear - populationStartYear + 1 }, (_, index) => populationStartYear + index);

function PopulationSeriesChart({ zones, year, onYearChange }: {
  zones: PopulationOption[];
  year: number;
  onYearChange: (year: number) => void;
}) {
  const values = years.map((item) => ({
    year: item,
    totals: zones.map((zone) => populationProjection(zone.projections, item)),
  }));
  const maximum = Math.max(1, ...values.flatMap(({ totals }) => totals.map((total) => total ?? 0)));
  const colors = ["bg-emerald-700", "bg-indigo-600", "bg-amber-700"];
  const zoneNames = zones.map(({ name }) => name).join(" y ");

  return (
    <figure className="mt-3 rounded-lg border border-stone-200 p-3">
      <figcaption className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-700">
        {zones.map((zone, index) => (
          <span key={zone.code}>
            <span aria-hidden="true" className={`mr-1 inline-block h-2 w-2 rounded-sm ${colors[index]}`} />{zone.name}
          </span>
        ))}
      </figcaption>
      <div className="overflow-x-auto">
        <div role="group" aria-label={`Elegir año en el gráfico de ${zoneNames}`}
          className="grid min-w-[38rem] gap-1 p-1" style={{ gridTemplateColumns: `repeat(${years.length}, minmax(0, 1fr))` }}>
          {values.map(({ year: item, totals }) => (
            <button key={item} type="button" aria-pressed={item === year}
              aria-label={`${item}: ${zones.map((zone, index) => {
                const total = totals[index];
                return `${zone.name}: ${total === undefined ? "Sin datos" : formatColombianNumber(total) + " habitantes proyectados"}`;
              }).join("; ")}`}
              onClick={() => onYearChange(item)}
              className="cursor-pointer rounded hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-emerald-800 aria-pressed:bg-emerald-50">
              <span aria-hidden="true" className="flex h-28 items-end justify-center gap-1 border-b border-stone-300 px-1">
                {totals.map((total, index) => (
                  <span key={index} className={`${zones.length === 3 ? "w-1/4" : "w-2/5"} rounded-t ${colors[index]}`}
                    style={{ height: `${(total ?? 0) * 100 / maximum}%` }} />
                ))}
              </span>
              <span className={`block py-1 text-center text-xs ${item === year ? "font-bold text-emerald-950" : "text-stone-600"}`}>{item}</span>
            </button>
          ))}
        </div>
      </div>
    </figure>
  );
}
const selectClass = "mt-2 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm";

function TerritorySelect({ label, value, other, options, onChange, optional = false, selectRef }: {
  label: string; value: string; other: string[]; options: PopulationOption[];
  onChange: (code: string) => void; optional?: boolean; selectRef?: Ref<HTMLSelectElement>;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold">{label}</label>
      <select id={id} ref={selectRef} className={selectClass} value={value} onChange={(event) => onChange(event.target.value)}>
        {optional && <option value="">Elige una tercera zona</option>}
        {(["comuna", "corregimiento"] as const).map((kind) => (
          <optgroup key={kind} label={kind === "comuna" ? "Comunas" : "Corregimientos"}>
            {options.filter((option) => option.kind === kind && !other.includes(option.code)).map((option) => (
              <option key={option.code} value={option.code}>{option.name}</option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
}

type Selection = { firstCode: string; secondCode: string; thirdCode: string; year: number; showRates: boolean };

export function PopulationComparison({ options, transportDate, amenitiesDate }: {
  options: PopulationOption[];
  transportDate: string;
  amenitiesDate: string;
}) {
  const params = useSearchParams();
  const [selection, setSelection] = useState(() => resolveComparisonSelection(params, options.map(({ code }) => code)));
  const [showThird, setShowThird] = useState(() => selection.thirdCode !== "");
  const thirdSelectRef = useRef<HTMLSelectElement>(null);
  const addThirdButtonRef = useRef<HTMLButtonElement>(null);
  const focusAfterThirdToggle = useRef<"select" | "button" | null>(null);
  const { firstCode, secondCode, thirdCode, year, showRates } = selection;
  const selectedCodes = [firstCode, secondCode, ...(thirdCode ? [thirdCode] : [])];

  useEffect(() => {
    const target = focusAfterThirdToggle.current;
    if (target === "select" && showThird) thirdSelectRef.current?.focus();
    if (target === "button" && !showThird) addThirdButtonRef.current?.focus();
    focusAfterThirdToggle.current = null;
  }, [showThird]);

  function updateSelection(change: Partial<Selection>) {
    const next = { ...selection, ...change };
    setSelection(next);
    const url = new URL(window.location.href);
    url.searchParams.set("zona1", next.firstCode);
    url.searchParams.set("zona2", next.secondCode);
    if (next.thirdCode) url.searchParams.set("zona3", next.thirdCode);
    else url.searchParams.delete("zona3");
    url.searchParams.set("anio", String(next.year));
    if (next.showRates) url.searchParams.set("tasas", "1");
    else url.searchParams.delete("tasas");
    window.history.replaceState(window.history.state, "", url);
  }
  const first = options.find((option) => option.code === firstCode);
  const second = options.find((option) => option.code === secondCode);
  const third = options.find((option) => option.code === thirdCode);
  const firstTotal = first && populationProjection(first.projections, year);
  const secondTotal = second && populationProjection(second.projections, year);
  const thirdTotal = third && populationProjection(third.projections, year);
  const comparedZones = [first, second, third].filter((zone): zone is PopulationOption => zone !== undefined);
  const canCompare = first && second && firstTotal !== undefined && secondTotal !== undefined &&
    (!thirdCode || (third && thirdTotal !== undefined));
  const linkParameters = Object.fromEntries([
    ...selectedCodes.map((code, index) => [`zona${index + 1}`, code]),
    ["anio", String(year)],
    ...(showRates ? [["tasas", "1"]] : []),
  ]);
  const exportName = `comparacion-medellin-${selectedCodes.join("-")}-${year}.csv`;

  function summaryText() {
    if (first && second && comparedZones.length === 2 && firstTotal !== undefined && secondTotal !== undefined) {
      return firstTotal === secondTotal
        ? "Ambas zonas tienen la misma población proyectada."
        : (firstTotal > secondTotal ? first.name : second.name) + " tiene " +
          formatColombianNumber(Math.abs(firstTotal - secondTotal)) + " habitantes proyectados más que " +
          (firstTotal > secondTotal ? second.name : first.name) + ".";
    }

    const totals = comparedZones.map((zone) => ({
      zone,
      total: populationProjection(zone.projections, year) ?? 0,
    }));
    const maximum = Math.max(...totals.map(({ total }) => total));
    const minimum = Math.min(...totals.map(({ total }) => total));
    if (maximum === minimum) return "Todas las zonas tienen la misma población proyectada.";
    const largest = totals.filter(({ total }) => total === maximum).map(({ zone }) => zone.name);
    const smallest = totals.filter(({ total }) => total === minimum).map(({ zone }) => zone.name);
    const lead = largest.length > 1
      ? largest.join(" y ") + " comparten la mayor población proyectada y superan a "
      : largest[0] + " tiene la mayor población proyectada y supera a ";
    return lead + smallest.join(" y ") + " por " + formatColombianNumber(maximum - minimum) + " habitantes.";
  }

  return (
    <section aria-label="Comparación por territorio" className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-6">
      <div className="grid gap-4 sm:grid-cols-[1fr_1fr_8rem]">
        <TerritorySelect label="Primera zona" value={firstCode} other={[secondCode, thirdCode]} options={options} onChange={(code) => updateSelection({ firstCode: code })} />
        <TerritorySelect label="Segunda zona" value={secondCode} other={[firstCode, thirdCode]} options={options} onChange={(code) => updateSelection({ secondCode: code })} />
        <div>
          <label htmlFor="comparison-year" className="text-sm font-semibold">Año</label>
          <select id="comparison-year" className={selectClass} value={year} onChange={(event) => updateSelection({ year: Number(event.target.value) })}>
            {years.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </div>
        {showThird && (
          <div className="flex items-end gap-2 sm:col-span-2">
            <div className="min-w-0 flex-1">
              <TerritorySelect label="Tercera zona (opcional)" value={thirdCode}
                other={[firstCode, secondCode]} options={options} optional
                selectRef={thirdSelectRef}
                onChange={(code) => updateSelection({ thirdCode: code })} />
            </div>
            <button type="button" onClick={() => {
              focusAfterThirdToggle.current = "button";
              updateSelection({ thirdCode: "" });
              setShowThird(false);
            }}
              className="rounded-lg border border-stone-300 px-3 py-2.5 text-sm text-stone-800">
              Quitar zona
            </button>
          </div>
        )}
      </div>
      {!showThird && (
        <button ref={addThirdButtonRef} type="button" onClick={() => {
          focusAfterThirdToggle.current = "select";
          setShowThird(true);
        }}
          className="mt-4 rounded-lg border border-emerald-800 px-3 py-2 text-sm font-medium text-emerald-900">
          Agregar tercera zona
        </button>
      )}
      {first && second && (
        <div className="mt-4 flex flex-wrap items-start gap-3">
          <CopyPageLink key={JSON.stringify(selection)} label="Copiar enlace de la comparación" parameters={linkParameters} />
          <a href={comparisonCsv(comparedZones, year, transportDate, amenitiesDate)}
            download={exportName}
            className="rounded-lg border border-emerald-800 px-3 py-2 text-sm font-medium text-emerald-900">
            Descargar comparación en CSV
          </a>
        </div>
      )}
      {canCompare && (
        <div className="mt-6">
          <table className="w-full text-left text-sm">
            <caption className="pb-3 text-left text-base font-semibold">Habitantes proyectados en {year}</caption>
            <thead className="border-b border-stone-200 text-stone-600">
              <tr>
                <th scope="col" className="pb-2">Zona</th>
                <th scope="col" className="pb-2 pl-2 text-right">Habitantes</th>
                <th scope="col" className="pb-2 pl-2 text-right">{annualChangeLabel}</th>
              </tr>
            </thead>
            <tbody>
              {comparedZones.map((option) => {
                const total = populationProjection(option.projections, year);
                const change = annualPopulationChange(option.projections, year);
                return <tr key={option.code} className="border-b border-stone-100">
                  <th scope="row" className="py-3 font-medium">
                    <Link className="underline underline-offset-4" prefetch={false} href={{ pathname: "/mapa", query: { zona: option.kind + ":" + option.code, anio: year } }}>
                      {option.name}
                    </Link>
                  </th>
                  <td className="py-3 pl-2 text-right tabular-nums">
                    {total === undefined ? "Sin datos" : formatColombianNumber(total)}
                  </td>
                  <td className="py-3 pl-2 text-right tabular-nums">
                    {change === undefined ? "Sin datos" : signedNumber.format(change.difference)}
                    {change?.ratio !== undefined && <span className="block text-xs text-stone-600">{signedPercent.format(change.ratio)}</span>}
                  </td>
                </tr>;
              })}
            </tbody>
          </table>
          <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-950">
            {summaryText()}
          </p>
        </div>
      )}
      {first && second && (
        <details className="mt-5 border-t border-stone-200 pt-4">
          <summary className="cursor-pointer text-sm font-semibold text-emerald-900">Ver serie anual completa</summary>
          <PopulationSeriesChart zones={comparedZones} year={year} onYearChange={(item) => updateSelection({ year: item })} />
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Serie anual de habitantes proyectados</caption>
              <thead className="border-b border-stone-200">
                <tr>
                  <th scope="col" className="pb-2">Año</th>
                  {comparedZones.map((zone) => <th key={zone.code} scope="col" className="px-2 pb-2 text-right">{zone.name}</th>)}
                </tr>
              </thead>
              <tbody>
                {years.map((item) => (
                  <tr key={item} className={item === year ? "bg-emerald-50" : "border-b border-stone-100"}>
                    <th scope="row" className="py-2 font-medium">{item}</th>
                    {comparedZones.map((option) => {
                      const total = populationProjection(option.projections, item);
                      return <td key={option.code} className="py-2 pl-2 text-right tabular-nums">
                        {total === undefined ? "Sin datos" : formatColombianNumber(total)}
                      </td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <a href={csvDownloadUrl([
            ["Año de proyección", "Código", "Zona", "Habitantes proyectados", annualChangeLabel, annualPercentLabel, "Fuente"],
            ...years.flatMap((item) => comparedZones.map((option) => {
              const change = annualPopulationChange(option.projections, item);
              return [
                item, option.code, option.name, populationProjection(option.projections, item) ?? "",
                change?.difference ?? "", csvPercent(change?.ratio), populationMetadata,
              ];
            })),
          ])} download={`serie-poblacion-medellin-${selectedCodes.join("-")}.csv`}
            className="mt-3 inline-block text-sm font-medium text-emerald-900 underline underline-offset-4">
            Descargar serie anual en CSV
          </a>
        </details>
      )}
      {!canCompare && <p role="status" className="mt-4 text-sm text-stone-700">No hay proyección disponible para ambas zonas en ese año.</p>}
      {first && second && (
        <div className="mt-5 border-t border-stone-200 pt-4">
          <label className="mb-3 flex items-center gap-2 text-sm text-stone-800">
            <input type="checkbox" checked={showRates} onChange={(event) => updateSelection({ showRates: event.target.checked })} />
            Mostrar tasas por cada 10.000 habitantes
          </label>
          <table className="w-full table-fixed text-left text-sm">
            <caption className="pb-3 text-left text-base font-semibold">Transporte, bibliotecas y parques</caption>
            <thead className="border-b border-stone-200">
              <tr>
                <th scope="col" className="w-2/5 pb-2">Indicador</th>
                {comparedZones.map((zone) => (
                  <th key={zone.code} scope="col" className="px-2 pb-2 text-right [overflow-wrap:anywhere]">{zone.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {mappedIndicators.map(({ key, label }) => (
                <tr key={key} className="border-b border-stone-100">
                  <th scope="row" className="py-2 font-medium">{label}</th>
                  {comparedZones.map((option) => {
                    const total = populationProjection(option.projections, year);
                    const rate = perTenThousand(option[key], total);
                    return <td key={option.code} className="py-2 pl-2 text-right tabular-nums">
                      {formatColombianNumber(option[key])}
                      {showRates && (
                        <span className="block text-xs text-stone-600">
                          {rate === undefined ? "Tasa sin datos" : rateNumber.format(rate) + " por 10.000"}
                        </span>
                      )}
                    </td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs text-stone-600">
            Conteos de <a className="underline" href={transportSource.copyright}>OpenStreetMap</a> dentro de los límites del mapa.
            Corte de transporte {transportDate} y de bibliotecas y parques {amenitiesDate}.
            Los conteos se mantienen al cambiar el año de la proyección poblacional.
            {showRates && ` Las tasas dividen los conteos del corte indicado por la población proyectada para ${year}.`}
          </p>
        </div>
      )}
    </section>
  );
}

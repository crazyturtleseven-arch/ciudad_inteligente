"use client";

import { useState } from "react";
import Link from "next/link";
import { urbanNoiseExposure } from "@/data/aburra-noise-2022";

const alphabeticalRows = Object.entries(urbanNoiseExposure);
type Order = "name" | "daytime-asc" | "daytime-desc" | "nighttime-asc" | "nighttime-desc";
const orderLabels: Record<Order, string> = {
  name: "nombre (A–Z)",
  "daytime-desc": "mayor exposición de día",
  "daytime-asc": "menor exposición de día",
  "nighttime-desc": "mayor exposición de noche",
  "nighttime-asc": "menor exposición de noche",
};

export function MunicipalNoiseTable({ profileSlugs }: { profileSlugs: readonly string[] }) {
  const [order, setOrder] = useState<Order>("name");
  const rows = order === "name"
    ? [...alphabeticalRows].sort(([, a], [, b]) => a.name.localeCompare(b.name, "es-CO"))
    : [...alphabeticalRows].sort(([, a], [, b]) => {
      const metric = order.startsWith("daytime") ? "daytime" : "nighttime";
      const difference = Number(a[metric].replace(",", ".")) - Number(b[metric].replace(",", "."));
      return (order.endsWith("desc") ? -difference : difference) || a.name.localeCompare(b.name, "es-CO");
    });

  return (
    <>
      <label className="mt-3 block text-sm font-medium text-emerald-950">
        Ordenar municipios
        <select
          value={order}
          onChange={(event) => {
            const value = event.target.value;
            if (
              value === "name" || value === "daytime-desc" || value === "daytime-asc"
              || value === "nighttime-desc" || value === "nighttime-asc"
            ) {
              setOrder(value);
            }
          }}
          className="ml-2 rounded-md border border-stone-400 bg-white p-2"
        >
          <option value="name">Nombre (A–Z)</option>
          <option value="daytime-desc">Mayor exposición de día</option>
          <option value="daytime-asc">Menor exposición de día</option>
          <option value="nighttime-desc">Mayor exposición de noche</option>
          <option value="nighttime-asc">Menor exposición de noche</option>
        </select>
      </label>
      <p aria-live="polite" className="sr-only">Municipios ordenados por: {orderLabels[order]}.</p>
      <table className="mt-3 w-full max-w-2xl text-sm text-stone-800">
        <caption className="pb-2 text-left font-semibold">Población urbana expuesta · 2022</caption>
        <thead className="border-b border-stone-300">
          <tr>
            <th scope="col" aria-sort={order === "name" ? "ascending" : undefined} className="py-2 text-left">Municipio</th>
            <th scope="col" aria-sort={order.startsWith("daytime") ? order.endsWith("desc") ? "descending" : "ascending" : undefined}
              className="py-2 text-right">Día<br />Más de 65 dB(A)</th>
            <th scope="col" aria-sort={order.startsWith("nighttime") ? order.endsWith("desc") ? "descending" : "ascending" : undefined}
              className="py-2 text-right">Noche<br />Más de 55 dB(A)</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-200">
          {rows.map(([slug, { name, daytime, nighttime }]) => (
            <tr key={slug}>
              <th scope="row" className="py-2 text-left font-medium">
                {profileSlugs.includes(slug) ? (
                  <Link href={`/ciudades/${slug}#local-noise`} prefetch={false} className="underline underline-offset-4">{name}</Link>
                ) : name}
              </th>
              <td className="py-2 text-right tabular-nums">{daytime} %</td>
              <td className="py-2 text-right tabular-nums">{nighttime} %</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

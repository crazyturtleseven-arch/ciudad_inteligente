"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { bogotaNoiseAnchor } from "@/config/noise";
type DirectoryCity = {
  slug: string;
  name: string;
  department: string;
  noise?: string;
  air: boolean;
  prices: boolean;
  security: boolean;
};

const indicators = { noise: "Ruido ambiental", air: "Calidad del aire", prices: "Precios (IPC)", security: "Seguridad municipal" };
type Indicator = keyof typeof indicators;
const indicatorKeys: Indicator[] = ["noise", "air", "prices", "security"];

function cityDestination(slug: string, indicator: Indicator | "") {
  if (indicator === "security") return "/seguridad";
  if (slug === "medellin") {
    if (indicator === "prices") return "/costo-de-vida#ipc-medellin";
    return indicator === "noise" ? "/ruido" : "/";
  }

  const city = `/ciudades/${slug}`;
  if (indicator === "noise") return city + (slug === "bogota" ? `#${bogotaNoiseAnchor}` : "#local-noise");
  if (indicator === "air") return city + "#local-air";
  if (indicator === "prices") return city + "#local-prices";
  return city;
}

function normalize(text: string) {
  return text.trim().toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
}

export function CityDirectory({ cities }: { cities: DirectoryCity[] }) {
  const searchInput = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const [indicator, setIndicator] = useState<Indicator | "">("");
  const query = normalize(search);
  const matches = cities.filter(({ name, department }) =>
    normalize(name).includes(query) || normalize(department).includes(query)
  ).filter((city) => !indicator || city[indicator]);
  const departments = [...new Set(matches.map(({ department }) => department))]
    .sort((a, b) => a.localeCompare(b, "es-CO"));

  return (
    <div className="mt-6 space-y-6">
      <div className="max-w-md">
        <label htmlFor="city-directory-search" className="block text-sm font-semibold text-emerald-950">
          Buscar ciudad o departamento
        </label>
        <div className="mt-2 flex items-center gap-2">
          <input
            ref={searchInput}
            id="city-directory-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-stone-400 bg-white px-3 py-2 text-base"
          />
          {search && (
            <button type="button" aria-label="Limpiar búsqueda de ciudades" onClick={() => {
              setSearch("");
              searchInput.current?.focus();
            }}
              className="shrink-0 rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium text-emerald-950 hover:bg-stone-50">
              Limpiar
            </button>
          )}
        </div>
      </div>
      <label className="block max-w-md text-sm font-semibold text-emerald-950">
        Indicador disponible
        <select value={indicator} onChange={(event) => setIndicator(event.target.value as Indicator | "")}
          className="mt-2 block w-full rounded-lg border border-stone-400 bg-white px-3 py-2 text-base">
          <option value="">Todos los indicadores</option>
          {indicatorKeys.map((key) => <option key={key} value={key}>{indicators[key]}</option>)}
        </select>
      </label>
      <p role="status" className="text-sm text-stone-700">
        {matches.length === 0 ? "No encontramos ciudades para esa búsqueda." :
          matches.length === 1 ? "1 ciudad" : `${matches.length} ciudades`}
      </p>
      {departments.map((department) => {
        const localCities = matches.filter((city) => city.department === department);
        return (
          <section key={department} aria-label={department}>
            <h2 className="font-editorial text-2xl text-emerald-950">{department}</h2>
            <ul className="mt-2 divide-y divide-stone-200 border-y border-stone-200">
              {localCities.map((city) => (
                <li key={city.slug}>
                  <Link href={cityDestination(city.slug, indicator)} prefetch={false} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 text-emerald-950 hover:underline">
                    <span className="font-semibold">{city.name}</span>
                    <span className="text-sm text-stone-700">
                      {indicatorKeys.filter((key) => city[key]).map((key) =>
                        key === "noise" ? city.noise : indicators[key]
                      ).join(" · ") || "Mapa y fuentes locales"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

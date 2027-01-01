"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { matchesTerritory, type TerritoryKind } from "@/config/map";

type ZoneGroup = {
  kind: TerritoryKind;
  label: string;
  zones: { code: string; name: string }[];
};

export function ZoneDirectory({ groups }: { groups: ZoneGroup[] }) {
  const searchInput = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const search = query.trim();
  const results = groups.map((group) => ({
    ...group,
    zones: group.zones.filter((zone) => matchesTerritory(zone, search)),
  })).filter(({ zones }) => zones.length > 0);
  const count = results.reduce((total, group) => total + group.zones.length, 0);

  return (
    <>
      <label htmlFor="zone-directory-search" className="block text-sm font-semibold text-emerald-950">Buscar zona</label>
      <div className="mt-2 flex max-w-xl items-center gap-2">
        <input ref={searchInput} id="zone-directory-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)}
          className="min-w-0 flex-1 rounded-xl border border-stone-300 bg-white px-4 py-3 text-base focus-visible:outline-2 focus-visible:outline-emerald-800"
          placeholder="Nombre o código" />
        {query && (
          <button type="button" aria-label="Limpiar búsqueda de zonas" onClick={() => {
            setQuery("");
            searchInput.current?.focus();
          }}
            className="shrink-0 rounded-lg border border-stone-300 px-3 py-3 text-sm font-medium text-emerald-950 hover:bg-stone-50">
            Limpiar
          </button>
        )}
      </div>
      <p role="status" className="mt-2 text-sm text-stone-700">
        {search && (count === 0 ? "No hay zonas que coincidan con la búsqueda." : count === 1 ? "1 zona encontrada" : count + " zonas encontradas")}
      </p>
      <div className="mt-4 grid items-start gap-3 sm:grid-cols-2">
        {results.map(({ kind, label, zones }) => (
          <details key={kind + ":" + search} open={search ? true : undefined}
            className="rounded-lg border border-stone-200 bg-white px-4 py-3">
            <summary className="cursor-pointer text-sm font-semibold text-emerald-900">{label} ({zones.length})</summary>
            <ul className="mt-2 grid gap-x-3 sm:grid-cols-2">
              {zones.map(({ code, name }) => (
                <li key={code}>
                  <Link className="inline-block py-2 text-sm text-emerald-900 underline underline-offset-4"
                    href={{ pathname: "/mapa", query: { zona: kind + ":" + code } }} prefetch={false}>
                    {name}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </>
  );
}

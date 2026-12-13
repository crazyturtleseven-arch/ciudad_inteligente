"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CopyPageLink } from "@/components/copy-page-link";
import { matchesTerritory, municipalBoundaryViewerUrl, populationMetadata, resolvePopulationYear, sourceLicense, territoryKinds, type TerritoryCollection, type TerritoryKind } from "@/config/map";

import type { MapPoint, TransportMode, TransportSnapshot, TransportStop } from "@/config/transport";
import { TransportControls } from "./transport-controls";

const emptyTransport: TransportSnapshot = { sourceTimestamp: "", license: "", stops: [] };

const BaseMap = dynamic(() => import("./base-map"), {
  ssr: false,
  loading: () => <p className="p-5 text-sm text-stone-700">Cargando mapa…</p>,
});

const TerritorySummary = dynamic(() => import("./territory-summary").then((module) => module.TerritorySummary), {
  ssr: false,
  loading: () => <p className="text-sm text-stone-700">Cargando ficha…</p>,
});

const empty: TerritoryCollection = { type: "FeatureCollection", features: [] };
const kinds = Object.keys(territoryKinds) as TerritoryKind[];

type TerritoryFeature = TerritoryCollection["features"][number];
const zoneKey = ({ properties }: TerritoryFeature) => properties.kind + ":" + properties.code;

function updateMapUrl(changes: Record<string, string | null>) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(changes)) {
    if (value === null) url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  }
  window.history.replaceState(window.history.state, "", url);
}

export default function Explorer() {
  const [data, setData] = useState<TerritoryCollection>(empty);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");
  const [query, setQuery] = useState("");
  const [showTransport, setShowTransport] = useState(false);
  const [transport, setTransport] = useState<TransportSnapshot>(emptyTransport);
  const [transportLoaded, setTransportLoaded] = useState(false);
  const [transportLoading, setTransportLoading] = useState(false);
  const [transportError, setTransportError] = useState(false);
  const transportRequest = useRef<Promise<boolean> | null>(null);
  const [transportMode, setTransportMode] = useState<TransportMode>("metro");
  const [selectedStop, setSelectedStop] = useState<TransportStop>();
  const [proximityPoint, setProximityPoint] = useState<MapPoint>();
  const [pickingPoint, setPickingPoint] = useState(false);
  const pointPickerButton = useRef<HTMLButtonElement>(null);
  const restorePointPickerFocus = useRef(false);
  function pickPoint(point: MapPoint, source: "map" | "center") {
    if (source === "center") restorePointPickerFocus.current = true;
    setProximityPoint(point);
    setPickingPoint(false);
    setSelectedStop(undefined);
  }
  useEffect(() => {
    if (!pickingPoint && restorePointPickerFocus.current) {
      restorePointPickerFocus.current = false;
      pointPickerButton.current?.focus();
    }
  }, [pickingPoint]);
  const stops = showTransport ? transport.stops.filter((stop) => stop.mode === transportMode) : [];
  const [projectionYear, setProjectionYear] = useState(() => resolvePopulationYear(undefined));
  const [kind, setKind] = useState<TerritoryKind>("comuna");
  const [selected, setSelected] = useState<TerritoryCollection["features"][number]>();
  const [noiseNeighborhood, setNoiseNeighborhood] = useState<string>();
  const [territoryAttempt, setTerritoryAttempt] = useState(0);
  const territoryStatus = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      controller.abort();
      setStatus("unavailable");
    }, 15_000);
    fetch("/api/territories", { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Cartografía no disponible");
        return response.json() as Promise<TerritoryCollection>;
      })
      .then((collection) => {
        if (controller.signal.aborted) return;
        const params = new URL(window.location.href).searchParams;
        const key = params.get("zona");
        const linkedZone = collection.features.find((feature) => zoneKey(feature) === key);
        const linkedKind = kinds.find((value) => value === params.get("tipo"));
        setData(collection);
        setProjectionYear(resolvePopulationYear(params.get("anio")));
        setKind(linkedZone?.properties.kind ?? linkedKind ?? "comuna");
        setQuery(params.get("buscar") ?? "");
        setSelected(linkedZone);
        setNoiseNeighborhood(linkedZone ? params.get("barrioRuido") ?? undefined : undefined);
        setStatus("ready");
      })
      .catch(() => { if (!controller.signal.aborted) setStatus("unavailable"); })
      .finally(() => window.clearTimeout(timeout));
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [territoryAttempt]);

  const visible = useMemo<TerritoryCollection>(() => ({
    ...data,
    features: data.features
      .filter(({ properties }) => properties.kind === kind && matchesTerritory(properties, query))
      .toSorted((a, b) => a.properties.name.localeCompare(b.properties.name, "es-CO")),
  }), [data, kind, query]);
  const coverage = useMemo(() => {
    const counts = new Map<TerritoryKind, number>(kinds.map((value) => [value, 0]));
    for (const feature of data.features) {
      const featureKind = feature.properties.kind;
      counts.set(featureKind, (counts.get(featureKind) ?? 0) + 1);
    }
    return counts;
  }, [data]);
  const unavailableKinds = kinds.filter((value) => coverage.get(value) === 0);
  const current = selected && visible.features.includes(selected) ? selected : undefined;

  const loadTransport = useCallback(() => {
    if (transportLoaded) return Promise.resolve(true);
    if (transportRequest.current) return transportRequest.current;

    setTransportLoading(true);
    setTransportError(false);
    const request = fetch("/datos/transport-osm.json", { cache: "force-cache" })
      .then((response) => {
        if (!response.ok) throw new Error("No se pudieron cargar las paradas de transporte.");
        return response.json() as Promise<TransportSnapshot>;
      })
      .then((snapshot) => {
        setTransport(snapshot);
        setTransportLoaded(true);
        return true;
      })
      .catch(() => {
        setTransportError(true);
        return false;
      })
      .finally(() => {
        transportRequest.current = null;
        setTransportLoading(false);
      });
    transportRequest.current = request;
    return request;
  }, [transportLoaded]);

  useEffect(() => {
    if (selected) void loadTransport();
  }, [selected, loadTransport]);

  function selectZone(feature: TerritoryFeature) {
    setSelected(feature);
    setSelectedStop(undefined);
    if (selected && zoneKey(selected) === zoneKey(feature)) {
      updateMapUrl({ zona: zoneKey(feature) });
    } else {
      setNoiseNeighborhood(undefined);
      updateMapUrl({ zona: zoneKey(feature), barrioRuido: null });
    }
  }

  function changeNoiseNeighborhood(name: string) {
    setNoiseNeighborhood(name);
    updateMapUrl({ barrioRuido: name });
  }

  function changeProjectionYear(year: number) {
    setProjectionYear(year);
    updateMapUrl({ anio: String(year) });
  }

  function changeQuery(value: string) {
    setQuery(value);
    updateMapUrl({ buscar: value.trim() || null });
  }

  function changeKind(value: TerritoryKind) {
    setKind(value);
    setSelected(undefined);
    setNoiseNeighborhood(undefined);
    updateMapUrl({ tipo: value === "comuna" ? null : value, zona: null, barrioRuido: null });
  }

  async function toggleTransport(enabled: boolean) {
    if (!enabled) {
      setShowTransport(false);
      setSelectedStop(undefined);
      setPickingPoint(false);
      setProximityPoint(undefined);
      return;
    }

    setShowTransport(true);
    if (!await loadTransport()) setShowTransport(false);
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[20rem_minmax(0,1fr)]">
      <section aria-label="Explorar territorios" className="col-start-1 row-start-2 flex min-w-0 flex-col gap-4 rounded-2xl border border-stone-200 bg-white p-4 lg:row-start-1">
        <div>
          <label htmlFor="territory-name" className="text-sm font-semibold">Buscar territorio</label>
          <input
            id="territory-name"
            value={query}
            onChange={(event) => changeQuery(event.target.value)}
            className="mt-2 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-emerald-700"
            placeholder="Nombre o código"
          />
        </div>
        <div role="group" aria-label="Tipo de territorio" className="flex flex-wrap gap-1.5">
          {kinds.map((value) => (
            <button type="button" key={value} aria-pressed={kind === value} onClick={() => changeKind(value)}
              className="rounded-full border border-stone-300 px-3 py-1.5 text-xs aria-pressed:border-emerald-800 aria-pressed:bg-emerald-800 aria-pressed:text-white">
              {territoryKinds[value]}
            </button>
          ))}
        </div>
        <p ref={territoryStatus} role="status" tabIndex={-1} className="text-sm text-stone-600">
          {status === "loading" ? "Buscando cartografía…" :
            status === "unavailable" ? "La cartografía territorial no está disponible en este momento." :
            data.features.length === 0 ? "Todavía no hay límites territoriales publicados." :
            visible.features.length === 0 ? (query.trim() ? "No hay territorios que coincidan con la búsqueda." : "No hay límites publicados para este tipo de territorio.") :
            visible.features.length === 1 ? "1 territorio" : new Intl.NumberFormat("es-CO").format(visible.features.length) + " territorios"}
        </p>
        {status === "unavailable" && (
          <button type="button" className="self-start text-sm font-semibold text-emerald-950 underline underline-offset-4"
            onClick={() => {
              territoryStatus.current?.focus();
              setStatus("loading");
              setTerritoryAttempt((attempt) => attempt + 1);
            }}>Reintentar carga de límites</button>
        )}
        {status === "ready" && (
          <section aria-label="Cobertura de límites territoriales" className="rounded-lg bg-stone-50 p-3 text-sm">
            <h2 className="font-semibold text-emerald-950">Cobertura de límites</h2>
            <ul className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1">
              {kinds.map((value) => (
                <li key={value}>{territoryKinds[value]}: {coverage.get(value) ?? 0}</li>
              ))}
            </ul>
            <p className="mt-2 text-stone-700">
              La referencia de comunas y corregimientos procede del{" "}
              <a href={populationMetadata} className="font-semibold underline underline-offset-2">producto DANE–Medellín del contrato de 2020</a>{" "}
              con licencia <a href={sourceLicense} className="font-semibold underline underline-offset-2">CC BY-SA 4.0</a>.
              La fecha identifica el producto de referencia; no confirma que los límites estén actualizados.
            </p>
            {unavailableKinds.length > 0 && (
              <p className="mt-2 text-stone-700">
                Sin límites publicados para {unavailableKinds.map((value) => territoryKinds[value]).join(" y ")}.
              </p>
            )}
            {unavailableKinds.some((value) => value === "barrio" || value === "vereda") && (
              <p className="mt-2 text-stone-700">
                El visor municipal externo declara actualización del 17 de diciembre de 2014 y no acredita una licencia
                de reutilización para estos polígonos.{" "}
                <a href={municipalBoundaryViewerUrl} target="_blank" rel="noopener noreferrer"
                  className="font-semibold underline underline-offset-2">
                  Consultar barrios y veredas en ArcGIS
                </a>
                . Estos límites no se copian al mapa de esta aplicación.
              </p>
            )}
            <p className="mt-2 text-stone-700">
              Solo se muestran límites habilitados para publicación y con licencia registrada. Consulta{" "}
              <Link href="/datos" prefetch={false} className="font-semibold underline underline-offset-2">fuentes y licencias</Link>.
            </p>
          </section>
        )}
        {current && <TerritorySummary feature={current} year={projectionYear} onYearChange={changeProjectionYear} transport={transport}
          transportLoaded={transportLoaded} transportError={transportError}
          noiseNeighborhood={noiseNeighborhood} onNoiseNeighborhoodChange={changeNoiseNeighborhood} />}
        <CopyPageLink key={JSON.stringify([kind, query, projectionYear, selected && zoneKey(selected), noiseNeighborhood])}
          label="Copiar enlace del mapa" disabled={status !== "ready"} />
        {visible.features.length > 0 && (
          <ul className="max-h-48 overflow-y-auto lg:max-h-64">
            {visible.features.map((feature) => (
              <li key={feature.properties.code}>
                <button type="button" aria-pressed={current === feature} onClick={() => selectZone(feature)}
                  className="w-full rounded px-2 py-2 text-left text-sm hover:bg-stone-100 aria-pressed:bg-emerald-50">
                  {feature.properties.name}
                </button>
              </li>
            ))}
          </ul>
        )}
        <TransportControls enabled={showTransport} loading={transportLoading} error={transportError}
          toggle={toggleTransport}
          mode={transportMode} chooseMode={(mode) => { setTransportMode(mode); setSelectedStop(undefined); }}
          selected={selectedStop} select={setSelectedStop} snapshot={transport}
          proximityPoint={proximityPoint} pickingPoint={pickingPoint} startPicking={() => setPickingPoint(true)}
          startPickingButtonRef={(element) => { pointPickerButton.current = element; }}
          clearPoint={() => { setProximityPoint(undefined); setPickingPoint(false); }} />
      </section>
      <section aria-label="Mapa interactivo de Medellín" className="isolate col-start-1 row-start-1 h-[49vh] min-h-80 overflow-hidden rounded-2xl border border-stone-200 bg-stone-200 lg:col-start-2 lg:h-[70vh]">
        <BaseMap data={visible} selected={current} select={selectZone}
          stops={stops} selectedStop={selectedStop} selectStop={setSelectedStop}
          proximityPoint={proximityPoint} pickingPoint={pickingPoint} pickPoint={pickPoint} />
      </section>
    </div>
  );
}

import medellinNoise from "../data/medellin-noise-2022.json";
import securityAnnual from "../data/security-annual.json";
import { populationReference } from "../data/population";
import transportSnapshot from "../../public/datos/transport-osm.json";
import amenitySnapshot from "../../public/datos/amenities-osm.json";
import { cityInflation } from "../data/city-inflation";
import { urbanNoiseExposure } from "../data/aburra-noise-2022";
import { aburraNoiseReportUrl, bogotaNoiseService } from "../config/noise";
import { airQualityObservations, airQualityReportUrl } from "../data/aburra-air-2025";
import { bogotaTransitSource } from "../config/bogota-transit";
import bogotaStations from "../../public/datos/bogota-transmilenio.json";

export interface PublicCatalogItem {
  id: "population" | "municipal-security" | "medellin-noise" | "transport" | "amenities" | "city-ipc" | "aburra-noise" | "aburra-air" | "bogota-noise" | "bogota-transit";
  name: string;
  coverage: string;
  licenseUrl: string | null;
  sourceUrl: string;
  records: number;
  sourceTimestamp: string | null;
  sourcePeriod?: string;
}

export interface PublicCatalog {
  datasets: PublicCatalogItem[];
  credentialsRequired: false;
  neonRequired: false;
}

export function buildPublicCatalog(): PublicCatalog {
  return {
    credentialsRequired: false,
    neonRequired: false,
    datasets: [
      {
        id: "population",
        name: "Proyección poblacional de comunas y corregimientos",
        coverage: "Medellín · 16 comunas y 5 corregimientos; no incluye límites de barrios ni veredas",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
        sourceUrl: "https://www.medellin.gov.co/giscatalogacion/srv/api/records/ec0cb4a3-5774-4eb3-8cd4-d0b4ec1c6682",
        records: populationReference.features.length,
        sourceTimestamp: null,
      },
      {
        id: "municipal-security",
        name: "Consolidado anual municipal de seguridad",
        coverage: "Medellín · 2003–2023",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
        sourceUrl: "https://medata.app.medellin.gov.co/node/16668",
        records: securityAnnual.length,
        sourceTimestamp: null,
      },
      {
        id: "medellin-noise",
        name: "Ruido por barrios de Medellín",
        coverage: "Comunas y barrios · 2022",
        licenseUrl: null,
        sourceUrl: "https://portalarea.metropol.gov.co/ambiental/Ruido/INFORME%20MAPA%20DE%20RUIDO%202022%20-%20%20MEDELLIN.pdf",
        records: medellinNoise.length,
        sourceTimestamp: null,
      },
      {
        id: "transport",
        name: "Paradas de transporte de OpenStreetMap",
        coverage: "Medellín · Metro, Metrocable y tranvía",
        licenseUrl: transportSnapshot.license,
        sourceUrl: "https://www.openstreetmap.org/copyright",
        records: transportSnapshot.stops.length,
        sourceTimestamp: transportSnapshot.sourceTimestamp,
      },
      {
        id: "amenities",
        name: "Bibliotecas y parques de OpenStreetMap",
        coverage: "Medellín · puntos nombrados",
        licenseUrl: amenitySnapshot.license,
        sourceUrl: "https://www.openstreetmap.org/copyright",
        records: amenitySnapshot.points.length,
        sourceTimestamp: amenitySnapshot.sourceTimestamp,
      },
      {
        id: "city-ipc",
        name: "Variación anual del IPC por ciudad",
        coverage: `Colombia · ${cityInflation.cities.length} ciudades, otras áreas urbanas agrupadas y total nacional`,
        licenseUrl: null,
        sourceUrl: cityInflation.source,
        records: cityInflation.cities.length + 2,
        sourceTimestamp: null,
        sourcePeriod: `${cityInflation.previousPeriod} y ${cityInflation.period}`,
      },
      {
        id: "aburra-noise",
        name: "Exposición urbana al ruido en el Valle de Aburrá",
        coverage: "Cabeceras urbanas · exposición estimada de día y de noche",
        licenseUrl: null,
        sourceUrl: aburraNoiseReportUrl,
        records: Object.keys(urbanNoiseExposure).length,
        sourceTimestamp: null,
        sourcePeriod: "2022",
      },
      {
        id: "aburra-air",
        name: "Calidad del aire en Envigado e Itagüí",
        coverage: "Resúmenes de PM2,5 en estaciones de monitoreo · comparación con 2024",
        licenseUrl: null,
        sourceUrl: airQualityReportUrl,
        records: Object.keys(airQualityObservations).length,
        sourceTimestamp: null,
        sourcePeriod: "2025",
      },
      {
        id: "bogota-noise",
        name: "Mapas estratégicos de ruido de Bogotá",
        coverage: "Consulta por punto · cuatro capas de la Secretaría Distrital de Ambiente, para día y noche en jornada ordinaria y dominical",
        licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
        sourceUrl: bogotaNoiseService,
        records: 4,
        sourceTimestamp: null,
        sourcePeriod: "2018–2021",
      },
      {
        id: "bogota-transit",
        name: "Estaciones troncales de TransMilenio",
        coverage: "Bogotá · estaciones registradas como existentes y operativas, incluidas las que tienen obras",
        licenseUrl: bogotaTransitSource.license,
        sourceUrl: bogotaTransitSource.url,
        records: bogotaStations.length,
        sourceTimestamp: bogotaTransitSource.date,
      },
    ],
  };
}

# Manual de operación

Resume cómo verificar, publicar y mantener el proyecto. Cada comando existe en `package.json`; los detalles de fuentes están en [DATA_SOURCES.md](DATA_SOURCES.md) y los de base de datos en [DATABASE.md](DATABASE.md). Los despliegues automáticos por push están desactivados en `vercel.json`: publicar es un paso explícito.

## 1. Verificación local antes de publicar

Ejecutar en este orden desde un clon con `npm ci`:

| Paso | Comando | Qué garantiza |
| --- | --- | --- |
| 1 | `npm run lint` | Reglas de ESLint |
| 2 | `npm run typecheck` | TypeScript estricto y tipos de rutas |
| 3 | `npm test` | Pruebas unitarias y de contrato (Vitest) |
| 4 | `npm run build` | Compilación de producción |
| 5 | `npm run check:static-routes` | Las páginas públicas y los CSV se prerenderizan |
| 6 | `npm run test:e2e` | Pruebas de navegador, incluida la estructura accesible de las páginas públicas (`accessibility.spec.ts`) |

Notas de entorno:
- Con una CA corporativa que intercepta TLS, `npm ci` puede fallar con `SELF_SIGNED_CERT_IN_CHAIN`. Usa `NODE_OPTIONS=--use-system-ca` (Node 22+). No desactives la verificación TLS.
- Si no puedes descargar Chromium, una configuración temporal de Playwright con `channel: "msedge"` ejecuta las pruebas con Edge instalado. CI usa Chromium.
- Las pruebas E2E arrancan `next start` en `127.0.0.1:3190` con `DATABASE_URL` vacío, de modo que usan solo los datos incluidos. Ejecuta `npm run build` antes.

## 2. Publicación y prueba de humo

1. Confirmar CI verde en el commit elegido.
2. Publicar en Vercel de forma explícita. La publicación con los datos incluidos funciona sin credenciales de Neon (`npm run check:deployment -- --public`; con un `.env` local con credenciales, `--public-local`).
3. Ejecutar la prueba de humo contra la URL pública: `SMOKE_BASE_URL=<origen HTTPS> SMOKE_EXPECTED_COMMIT=<SHA completo> npm run test:smoke -- --reporter=html`. También puede lanzarse el flujo **Smoke de Vercel** desde Actions con el SHA completo.
4. Conservar los adjuntos `revision-publicada.json`, `cabeceras-de-cache.json` y `transferencia-territorial.json` y registrar en `PROGRESS.md` la URL, el SHA observado y el resultado.
5. Si hay base de datos, verificar con `npm run check:deployment` los logins `ciudad_reader` (lectura), directo (migraciones) y `ciudad_ingest` (ingesta). El comando imprime estados, nunca valores.

## 3. Actualización de datos versionados

| Dato | Comando | Notas |
| --- | --- | --- |
| Referencia poblacional | `npm run geo:population` | Lee dos servicios públicos y actualiza el GeoJSON versionado |
| Seguridad municipal | `npm run data:security` | Descarga y valida el consolidado MEData |
| Transporte OSM | `npm run geo:transport` | ODbL; se carga solo al activar la capa |
| Bibliotecas y parques OSM | `npm run geo:amenities` | Usa Overpass de OSM Colombia |
| Límites GeoMedellín | `npm run geo:import` (`-- --stage` guarda borradores) | `--stage` requiere `DATABASE_URL_INGEST`; no publica geometrías |
| Historial de sincronización | `npm run geo:history` | Últimas 30 ejecuciones, transacción de solo lectura |

Tras regenerar un dato: revisar el diff, ejecutar la verificación completa, actualizar la fuente y la fecha en `DATA_SOURCES.md` y registrar el cambio en `PROGRESS.md`.

## 4. Seguridad y secretos

- Los secretos solo existen en el entorno del proceso o del servidor; `.env` está excluido de Git.
- La sincronización externa llama `POST /api/sync/geomedellin` con `Authorization: Bearer <SYNC_SECRET>` y usa `DATABASE_URL_INGEST`. No hay rutas web de administración (`/admin` y `/api/admin/*` responden 404).
- La lectura pública usa el rol de mínimos privilegios `ciudad_reader`.

## 5. Plan gratuito y límites conocidos

- Las páginas públicas son estáticas y no consumen base de datos; el mapa lee la API territorial con cachés de 15 s (con base) y comparte lecturas concurrentes dentro de una instancia.
- Pendiente de medir en Vercel: transferencia, TTL y ETag reales de la API territorial (ver `PROGRESS.md`).
- Bloqueos vigentes: F2-03 y F3-01 (fuente catastral sin licencia, vigencia y conciliación de códigos confirmadas) impiden publicar geometrías de barrios y veredas.
- Para incidencias abiertas consulta [KNOWN_ISSUES.md](KNOWN_ISSUES.md).

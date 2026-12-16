# Ciudad Inteligente Colombia

Mapas e indicadores para conocer ciudades y municipios de Colombia. La cobertura se indica en cada ficha.

## Arranque local

Con Node.js 20.20 o posterior y npm:

```sh
npm ci
npm run dev
```

Abre [localhost:3000](http://localhost:3000). La página inicial de arranque funciona sin credenciales. La configuración prevista para el núcleo se documenta en `.env.example`.

## Verificación

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run check:static-routes
npx playwright install --only-shell chromium
npm run test:e2e
```

Playwright arranca la compilación de producción en el puerto local 3190. En Linux CI se instalan también las dependencias de Chromium con `--with-deps`.
Las pruebas de navegador cubren la navegación por teclado, el indicador de foco visible, la cancelación con Escape de la selección de puntos, el foco al añadir o quitar una zona del comparador y los controles de zoom en español de ambos mapas.
`check:static-routes` comprueba después del build que las páginas públicas, las fichas de ciudad, el inventario JSON y las descargas CSV de IPC y ruido municipal siguen prerenderizándose como contenido estático.
El directorio de zonas aplaza la precarga de cada ficha del mapa hasta que se selecciona una zona.

- [Plan y criterios de aceptación](PLAN.md)
- [Progreso](PROGRESS.md) y [decisiones](DECISIONS.md)
- [Fuentes de datos](docs/DATA_SOURCES.md)
- [Arquitectura](docs/ARCHITECTURE.md), [base de datos](docs/DATABASE.md), [metodología](docs/SCORING_METHODOLOGY.md) y [manual de operación](docs/OPERATIONS.md)
- [Limitaciones](docs/KNOWN_ISSUES.md)

## Verificar la fuente de límites

Ejecuta `npm run geo:import` para descargar y conciliar los límites sin conexión a la base. Con `npm run geo:import -- --stage`, define antes `DATABASE_URL_INGEST` en el entorno del proceso con un login del rol de ingesta. Ese comando solo guarda borradores. Consulta [las migraciones y la prueba PostGIS](docs/DATABASE.md).

La licencia vectorial de CartografiaBase 9/10 no está confirmada. Ejecuta la descarga solo en un entorno aislado para verificación; no uses `--stage` con bases compartidas o de producción ni publiques esos polígonos. La alternativa catastral CC BY 4.0 requiere aún validar vigencia, clasificación institucional y códigos antes de importarla. Véase el estado y la evidencia en [fuentes de datos](docs/DATA_SOURCES.md).

## Antes de desplegar en Vercel

Los pushes a Git tienen desactivado el despliegue automático mediante vercel.json. Cuando esté lista la configuración de producción, el despliegue será un paso explícito.

La primera versión pública cubre 16 comunas y 5 corregimientos. Incluye mapa, fichas, proyecciones de población, comparador, descargas CSV, transporte y servicios de OpenStreetMap y seguridad a escala municipal. El comparador usa datos locales prerenderizados y restaura las selecciones compartidas desde la URL en el cliente. Las fichas del mapa enlazadas desde la comparación se solicitan al elegir una zona, no se precargan para todas las filas visibles. Las fuentes y licencias se documentan en el [catálogo de datos](docs/DATA_SOURCES.md).

- [ ] Verificar que el commit a publicar tenga CI en verde, incluida la comprobación pública, el build y Playwright.
- [ ] Tras autorizar el despliegue, comprobar en la URL de Vercel que el inicio abre una ficha, el mapa carga sus capas, el comparador descarga el CSV y la página de seguridad muestra la serie municipal.

`GET /api/catalog` publica un inventario de fuentes locales y externas, con licencias, cobertura y cantidad de registros. El inventario se genera con metadatos incluidos en el proyecto y no consulta Neon ni las fuentes externas. La respuesta conserva caché de navegador por 300 segundos y caché compartida por 86.400 segundos.

La página [/datos](/datos) presenta ese catálogo con fuentes, cobertura, cantidad y licencias verificadas; los conjuntos pendientes de validación se identifican claramente. Se genera desde los datos locales y no hace consultas de base de datos en tiempo de ejecución.

La prueba de humo se ejecuta con `npm run test:smoke` después de `npm run build`. Para verificar una publicación, define `SMOKE_BASE_URL` con el origen HTTPS de Vercel y ejecuta el mismo comando. Con esa variable, Playwright usa la URL indicada y ejecuta únicamente la prueba de humo.

La prueba comprueba el TTL del navegador en ambos entornos. Las directivas de caché compartida se verifican en la respuesta local, porque el CDN de Vercel las consume antes de devolver la respuesta al cliente.

Para verificar también la revisión publicada, define `SMOKE_EXPECTED_COMMIT` con el SHA completo que esperas ver. Los builds que reciben `VERCEL_GIT_COMMIT_SHA` incluyen ese valor como metadato en la página. Vercel proporciona la variable en despliegues vinculados a Git con sus variables del sistema habilitadas.

Usa `npm run test:smoke -- --reporter=html` para conservar el informe. Las verificaciones de páginas y fichas adjuntan `cabeceras-de-cache.json` con el origen, el commit esperado y las cabeceras observadas por ruta. Un estado HTTP o una política de caché incorrectos se registran sin detener la comprobación de las demás rutas.

Después de publicar, también puedes ejecutar **Smoke de Vercel** desde **Actions** con el SHA completo publicado. El flujo comprueba la URL pública del proyecto y guarda el informe HTML durante siete días, incluso si hay fallos de la prueba.

El informe adjunta `revision-publicada.json` con la URL final, el estado HTTP y los SHA esperado y observado. Si la portada no incluye el metadato de revisión, el valor observado queda en `null`.

El artefacto del flujo incluye también `transferencia-territorial.json`. Registra los bytes de cuerpo tal como se reciben al solicitar gzip y, si la API responde 200 con un ETag, repite la solicitud con ese validador. Las cabeceras HTTP quedan fuera del conteo.

El smoke test también comprueba las cabeceras públicas de seguridad en una página y en la API de territorios.

Las rutas `/robots.txt` y `/sitemap.xml` facilitan el descubrimiento público de las páginas locales y de las fichas de ciudad. Se sirven con caché compartida de 300 segundos en navegador y 86.400 segundos en CDN, sin variables ni consultas de base de datos.
La prueba de humo verifica sus tipos de contenido y que cada URL del sitemap sea absoluta, pertenezca al mismo origen y no apunte a una ruta de API.

El paquete local de referencia incluye 21 límites: 16 comunas y 5 corregimientos, derivados del producto DANE–Medellín de 2020 con licencia CC BY-SA 4.0; no incluye límites de barrios ni veredas. OSM no ha acreditado cobertura completa y las alternativas catastrales siguen pendientes de validación de vigencia, clasificación y códigos. La API solo suma otros polígonos habilitados para publicación y con licencia registrada; el mapa cuenta los resultados recibidos y señala los tipos sin límites. Consulta el [catálogo de fuentes](docs/DATA_SOURCES.md); el [plan original](PLAN.md) conserva los criterios para ampliar la cartografía.

Cuando faltan barrios o veredas, el mapa enlaza al visor municipal externo para consulta. El servicio declara actualización de 2014 y no acredita una licencia para reutilizar sus polígonos; por eso no se copian a este proyecto. Los límites locales de comunas y corregimientos siguen disponibles.

Si se incorpora Neon a la publicación:

- [ ] Probar DATABASE_URL con un login del rol ciudad_reader en la base de producción.
- [ ] Verificar DATABASE_URL_DIRECT para aplicar migraciones fuera del proceso web.
- [ ] Verificar DATABASE_URL_INGEST para la sincronización mediante un login de ingesta.
- [ ] Configurar SYNC_SECRET cuando se habilite la sincronización automática.

Para revisar una publicación con los datos incluidos, ejecuta `npm run check:deployment -- --public`. El mapa, el comparador y la serie de seguridad municipal pueden funcionar en Vercel sin variables de entorno. Si defines `DATABASE_URL`, la comprobación pública exige un login de lectura con privilegios mínimos.

Si tu `.env` local tiene credenciales que no vas a copiar a Vercel, `npm run check:deployment -- --public-local` indica cómo preparar la publicación con los datos incluidos sin cargar esas credenciales. Verifica esa modalidad con el build y las pruebas de humo.

Ejecuta `npm run check:deployment` para comprobar las conexiones de lectura, migración e ingesta de Neon y la presencia de la clave de sincronización. Las credenciales de migración e ingesta corresponden a sus respectivos procesos. Ambos comandos imprimen estados sin valores de configuración.

El mapa base está en /mapa. La búsqueda y las fichas usan únicamente territorios publicados con licencia registrada. Si la cartografía todavía no está disponible, el mapa base se puede navegar. Véanse los [avisos de terceros](docs/THIRD_PARTY_NOTICES.md).

## Sincronizar borradores de GeoMedellín

La opción npm run geo:import -- --stage registra la ejecución tras aplicar las migraciones. Un programador externo puede invocar POST /api/sync/geomedellin con Authorization: Bearer <SYNC_SECRET> cuando se habilite el entorno. Las credenciales se configuran exclusivamente en el servidor. La ruta usa DATABASE_URL_INGEST y no requiere cuerpo.

Una ejecución simultánea recibe HTTP 409. La fuente indisponible devuelve 502 y una falla de escritura devuelve 503. La bitácora privada conserva el origen de la ejecución, el resultado y los conteos. El bloqueo se libera al cerrar la transacción. El programador externo queda pendiente hasta confirmar el entorno de producción.

## Consultar la bitácora

Con DATABASE_URL_INGEST configurada y las migraciones aplicadas, ejecuta npm run geo:history para consultar las últimas 30 ejecuciones. El comando usa una transacción de solo lectura. El mapa y las fichas se consultan sin cuenta.

La referencia poblacional del mapa se puede regenerar con npm run geo:population. El comando lee dos servicios públicos y actualiza el GeoJSON versionado. Consulta [la fuente, atribución y licencia](docs/DATA_SOURCES.md#referencia-poblacional-de-comunas-y-corregimientos).

La vista /seguridad usa el consolidado anual de MEData. Ejecuta npm run data:security para volver a descargar y validar la referencia municipal versionada.

En /mapa puedes activar la capa de transporte. Ejecuta npm run geo:transport para regenerar la descarga ODbL desde OpenStreetMap. La referencia estática de 10 KB se descarga solo al activar la capa; no aumenta la carga inicial del mapa ni ejecuta una función o consulta de base de datos. El navegador puede reutilizarla al volver a activar el transporte.

Las fichas incluyen bibliotecas y parques con nombre cartografiados en OpenStreetMap. Ejecuta npm run geo:amenities para regenerar esta referencia con Overpass de OSM Colombia.

## Enlaces a fichas del mapa

Al seleccionar una zona en /mapa, la URL conserva su tipo y código municipal. Puedes compartir la dirección o recargarla para volver a la misma ficha. La pantalla solo abre zonas presentes en el catálogo público.

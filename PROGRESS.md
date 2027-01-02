# Progreso

## 1 de enero de 2027

- **F9-01 — Prueba accesible del respaldo de copia en el comparador.** La CI de `main` encontró que la prueba E2E buscaba una etiqueta con un punto final que no existe en el campo etiquetado; el flujo de producción no estaba roto. Se corrigió el localizador y ahora la prueba también comprueba que el foco vuelve al campo y que la URL completa queda seleccionada. **Verificado localmente:** `npm ci --no-audit --no-fund --prefer-offline` (430 paquetes, con `NODE_OPTIONS=--use-system-ca`), `npm run lint`, `npm run typecheck`, `npm test` (53), `npm run build`, `npm run check:static-routes` (32), `npx playwright install --only-shell chromium`, `npm run test:e2e` (74 aprobadas, 1 omitida: verificación de revisión pública que requiere `SMOKE_EXPECTED_COMMIT`) y `git diff --check`. Sin cambios de runtime, dependencias, datos ni rutas. Commit [0598f80](https://github.com/crazyturtleseven-arch/ciudad_inteligente/commit/0598f80c0c63f4b7af7ae84aab5e8a950a76bee5) · [PR #121](https://github.com/crazyturtleseven-arch/ciudad_inteligente/pull/121), abierto por `sevencallturtle-ops`; CI remota aprobada para el commit de documentación [90f098e](https://github.com/crazyturtleseven-arch/ciudad_inteligente/commit/90f098e9d540318be800b15d68128c5abaa380de) ([ejecución](https://github.com/crazyturtleseven-arch/ciudad_inteligente/actions/runs/53237776813)); fusión pendiente. Evidencia de la falla inicial: [CI en main](https://github.com/crazyturtleseven-arch/ciudad_inteligente/actions/runs/53232562110).
- **F9-01 — Limpieza accesible del directorio de ciudades.** Se añadió un botón “Limpiar” junto a la búsqueda de ciudad o departamento; al activarlo vacía la consulta y devuelve el foco al campo. **Validación:** `npm ci --no-audit --no-fund --prefer-offline` restauró 430 paquetes, `npm run lint`, `npm run typecheck`, `npm test` (53), `npm run build`, `npm run check:static-routes` (32) y `npx playwright test tests/e2e/cities.spec.ts --grep "busca ciudades y departamentos"`. Sin cambios de dependencias, datos, rutas públicas ni despliegues. Commit [0d4a3e09d5d4d2f3f3d18ca0088af8c5f85765ae](https://github.com/crazyturtleseven-arch/ciudad_inteligente/commit/0d4a3e09d5d4d2f3f3d18ca0088af8c5f85765ae) · [PR #120](https://github.com/crazyturtleseven-arch/ciudad_inteligente/pull/120), abierto por `sevencallturtle-ops`.
- **F9-01 — Respaldo accesible al copiar enlaces.** Si el portapapeles falla, el componente enfoca un campo de solo lectura etiquetado y seleccionado para que teclado y tecnologías de asistencia puedan copiar la URL manualmente. **Validación:** `npm ci`, `git diff --check`, `npm run lint`, `npm run typecheck`, `npm test` (53), `npm run build`, `npm run check:static-routes` (32) y `npx playwright test tests/e2e/noise.spec.ts --grep "muestra y enfoca un enlace de respaldo"` (1). No se añadieron dependencias ni rutas. Commit [491c9ed](https://github.com/crazyturtleseven-arch/ciudad_inteligente/commit/491c9ed018766f1064c22dce39556b84ea303825) · [PR #119](https://github.com/crazyturtleseven-arch/ciudad_inteligente/pull/119), creado desde `sevencallturtle-ops`.
- **F9-01 — Anuncio accesible de paginación del directorio de ruido.** El número de página ahora se expone como estado `aria-live="polite"`; Playwright verifica su anuncio al avanzar, y los selectores de la prueba distinguen este estado del resumen de resultados incluso cuando no hay coincidencias. **Verificado:** `npm run lint`, `npm run typecheck`, `npm test` (53), `npm run build`, `npm run check:static-routes` (32), `npx playwright test tests/e2e/noise.spec.ts` (13) y `git diff --check`. Sin cambios de dependencias, datos, rutas ni despliegues. [PR #118](https://github.com/crazyturtleseven-arch/ciudad_inteligente/pull/118), creado desde `sevencallturtle-ops`.
- **F9-01 — Limpieza accesible de búsquedas.** Se añadieron botones “Limpiar” con nombre accesible en el directorio de zonas y en el directorio de ruido; al activarlos se vacía la consulta, se restablece la primera página de ruido y el foco vuelve al campo de búsqueda. **Verificado:** `npm run lint`, `npm run typecheck`, `npm test` (53), `npm run build`, `npm run check:static-routes` (32) y Playwright para `map.spec.ts` y `noise.spec.ts` (28). El commit [ce0dbd1](https://github.com/crazyturtleseven-arch/ciudad_inteligente/commit/ce0dbd15ee5b9b7e5c7b15c05fe97df0f89834f1) implementa y prueba la mejora; no cambia dependencias ni rutas públicas.
- **F9-01 — Salto accesible en todas las páginas.** La prueba E2E recorre las rutas públicas y las fichas de ciudad, y activa con Tab y Enter el enlace para saltar al contenido; comprueba tanto el foco inicial como el destino enfocado, no solo la presencia del enlace. **Verificado:** `npm run lint`, `npm run typecheck`, `npm test` (53), `npm run build`, `npm run check:static-routes` (32) y `npx playwright test tests/e2e/accessibility.spec.ts` (1 prueba aprobada). Sin dependencias nuevas ni cambios en el runtime. [PR #115](https://github.com/crazyturtleseven-arch/ciudad_inteligente/pull/115) · [merge commit `5a16927`](https://github.com/crazyturtleseven-arch/ciudad_inteligente/commit/5a16927d787abd15f0d85d02b3343663c1d4371c).
- **F9-01 — Accesibilidad de navegación.** La prueba E2E de estructura pública comprueba que el enlace para saltar al contenido tenga un destino enfocable y que cada landmark `nav` tenga un nombre accesible. **Verificado:** `npm run lint`, `npm run typecheck`, `npm test` (53), `npm run build`, `npm run check:static-routes` (32) y `npx playwright test tests/e2e/accessibility.spec.ts` (1 prueba aprobada). Las dependencias se copiaron de un worktree con el mismo hash de `package-lock.json`, tras comprobar versiones con `npm ls`; no cambiaron los manifests ni el lockfile. [PR #114](https://github.com/crazyturtleseven-arch/ciudad_inteligente/pull/114) · [merge commit `4de6454`](https://github.com/crazyturtleseven-arch/ciudad_inteligente/commit/4de64547a9f618e72e40093cfee2e94eaf2ecb58).
- **F9-01 — Cobertura de precarga del menú del mapa.** La prueba E2E obtiene todos los destinos del menú principal y falla si alguno se precarga antes de seleccionarlo; no hubo cambios de runtime. **Verificado:** `npm run lint`, `npm run typecheck`, `npm test` (53), `npm run build`, `npm run check:static-routes` (32) y `npm run test:e2e` (73 aprobadas, 1 omitida; la verificación de revisión pública requiere `SMOKE_EXPECTED_COMMIT`). [Commit `6665733`](https://github.com/crazyturtleseven-arch/ciudad_inteligente/commit/6665733e98750d2130da9f75f8f647878243d9f3).
- **Estado de PRs recientes.** `gh pr view` confirmó que #114 se fusionó el 1 de enero de 2027 con `4de64547a9f618e72e40093cfee2e94eaf2ecb58` y #115 el mismo día con `5a16927d787abd15f0d85d02b3343663c1d4371c`; no se modificaron esos PRs. [PR #114](https://github.com/crazyturtleseven-arch/ciudad_inteligente/pull/114) · [PR #115](https://github.com/crazyturtleseven-arch/ciudad_inteligente/pull/115).

## 16 de diciembre de 2026

- **Estructura accesible y manual de operación (F9-01).** Nueva prueba `tests/e2e/accessibility.spec.ts` recorre las 9 páginas públicas y las fichas de ciudades y comprueba `lang` en español, título, un solo `main` y un solo `h1`, imágenes con `alt`, ids únicos y nombre accesible en enlaces, botones y campos. Pasó sin hallazgos tras corregir dos falsos positivos del propio chequeo (`innerText` en contenido no renderizado y `lang="es-CO"`). No sustituye una auditoría con axe-core, ni revisa contraste ni lector de pantalla: la instalación de `@axe-core/playwright` fue denegada por el runtime, así que **pendiente:** añadirla desde un registry autorizado y ejecutar una auditoría con axe en las rutas públicas. Se creó `docs/OPERATIONS.md` (verificación, publicación y smoke, actualización de datos, seguridad, plan gratuito) enlazado desde el README. Se endureció `comparison.spec.ts` (espera el atributo `download` antes del clic) tras una falla intermitente en corrida completa. **Verificado:** lint, typecheck, `npm test` (53), build, `check:static-routes` (32) y E2E con Edge. **Pendiente de F9-01:** push por el usuario, CI, `Smoke de Vercel` con el SHA publicado, medición del plan gratuito en Vercel, auditoría con axe y revisión manual con lector de pantalla.

- **Anuncio del orden de ruido (F9-01, accesibilidad).** Al cambiar el selector «Ordenar municipios», una región `aria-live="polite"` solo para lectores de pantalla anuncia «Municipios ordenados por: …»; Playwright lo verifica. **Verificado:** `npm run lint`, `npm run typecheck`, `npm test` (53), `npm run build`, `npm run check:static-routes` (32 rutas) y E2E completo (72 aprobadas, 1 omitida) con Edge (`channel: "msedge"`), porque la instalación de Chromium sigue denegada; `npm ci` requiere `NODE_OPTIONS=--use-system-ca`. Una corrida previa tuvo una falla intermitente en `comparison.spec.ts` (CSV) que pasó al repetirla; conviene vigilarla en CI. **Siguiente paso:** push por el usuario, CI y `Smoke de Vercel`. F2-03 y F3-01 siguen bloqueadas por fuente/licencia; el resto de fases depende de ellas.

- **Verificación de F9-01 (presupuesto y orden de ruido).** Los cambios ya estaban en `main` (`ee20d9a`). `npm ci` falló con `SELF_SIGNED_CERT_IN_CHAIN` en `registry.npmjs.org`; se resolvió sin desactivar TLS usando `NODE_OPTIONS=--use-system-ca` (Node 24 confía en la CA corporativa del almacén de Windows). **Ejecutado y aprobado:** `npm run lint`, `npm run typecheck`, `npm test` (53 pruebas Vitest), `npm run build`, `npm run check:static-routes` (32 rutas) y la suite E2E completa (72 aprobadas, 1 omitida). **Correcciones de pruebas:** el locator `getByRole("alert")` también coincidía con el anunciador de rutas de Next.js (ahora filtra por texto «Corrige»), y `cities.spec.ts` usaba los valores antiguos `daytime`/`nighttime` del selector (ahora `daytime-desc`/`nighttime-desc`). **Limitación:** la descarga de Chromium con `npx playwright install` fue denegada por el runtime; el E2E se corrió con Microsoft Edge instalado (`channel: "msedge"`, config temporal ya eliminada), no con Chromium de Playwright. En CI sigue usándose Chromium. **Siguiente paso:** el usuario hace `git push`; después ejecutar CI y `Smoke de Vercel` contra el commit publicado. F2-03 y F3-01 siguen bloqueadas por licencia, vigencia y conciliación de códigos de la fuente catastral (ver `docs/DATA_SOURCES.md`), por lo que no se avanzó en ellas. Para reproducir localmente sin Chromium: config Playwright con `projects: [{ use: { channel: "msedge" } }]`.

- **F9-01 — Presupuesto mensual.** La calculadora conserva los valores digitados y valida que cada importe sea un entero no negativo dentro del rango seguro; señala los errores con `aria-invalid` y una descripción asociada, y bloquea la comparación y descarga mientras haya valores inválidos. Los totales, saldos, diferencias anuales y valores exportados usan enteros exactos para evitar pérdida de precisión al sumar varias categorías. Se añadieron pruebas Playwright para decimales, negativos, valores fuera de rango y totales grandes. **Verificación local:** pasó `git diff --check`; smoke de Node para los criterios numéricos, formato de importes grandes y saldos positivo, negativo y cero. **Pendiente:** las pruebas del navegador, ESLint, TypeScript y build no se ejecutaron: `npm ci` contra npmjs falló con `SELF_SIGNED_CERT_IN_CHAIN` y el intento con el mirror interno fue denegado; `node_modules` sigue incompleto. Otra sesión debe instalar desde un registry autorizado con su CA confiable, sin desactivar TLS, y ejecutar las verificaciones.

- **F9-01 — Orden de exposición al ruido.** La tabla del Valle de Aburrá ahora ordena explícitamente los municipios por nombre colombiano o por menor/mayor exposición diurna y nocturna. El encabezado de columna comunica el orden activo mediante `aria-sort`; se añadieron pruebas Playwright para orden diurno ascendente/descendente, orden nocturno ascendente y el estado accesible de la columna activa. Un smoke de Node verificó que los diez registros locales quedan ordenados por ambas medidas en las dos direcciones. **Pendiente:** ejecutar la prueba E2E junto con las de costo de vida, tras instalar las dependencias.

- **Edición parcial de pruebas.** En una llamada `apply_patch` de dos archivos, quedaron aplicadas las pruebas de presupuesto en `tests/e2e/cost-of-living.spec.ts` y las pruebas previas de ruido en `tests/e2e/noise.spec.ts`; el hunk para comprobar las filas nocturnas fue denegado. Tras la autorización posterior del usuario se añadió esa aserción. Ambas pruebas focalizadas siguen pendientes de ejecución.

- **Siguiente paso recomendado.** En otra sesión local, instalar las dependencias bloqueadas por `package-lock.json` mediante un registry autorizado y una CA confiable; ejecutar `npm run typecheck`, `npm run lint` y `npx playwright test tests/e2e/cost-of-living.spec.ts tests/e2e/noise.spec.ts`; corregir cualquier fallo y luego correr la suite completa definida en README. No desactivar la verificación TLS. Registrar aquí los resultados reales antes de integrar o publicar. El intento de commit local en la rama aislada fue denegado por el runtime; los cambios quedan preparados, sin commit ni push. `main` no se modifica; para reintentar el commit se requiere una nueva autorización del usuario.

- **Bloqueo de cartografía.** F2-03 y F3-01 permanecen bloqueadas hasta confirmar vigencia, clasificación institucional y conciliación de códigos de la fuente catastral; esta entrega no incorpora ni publica geometrías nuevas.

## Seguimiento de la publicación

- **Espera acotada para los límites.** El mapa cancela en el navegador la descarga territorial si sigue pendiente después de 15 segundos y muestra el reintento manual. Playwright adelanta el reloj, confirma que no se dispara otro intento automático y recupera la cobertura al reintentar. No cambia el plazo de la consulta en PostgreSQL. **Sigue:** revisar carga y caché en la URL pública con el SHA confirmado después de publicar.

- **Recuperación del mapa tras una falla HTTP.** Cuando falla la descarga de límites, el mapa muestra un botón para reintentar. La prueba de Playwright simula HTTP 503, usa Enter y comprueba que el reintento restaura la ficha del enlace, conserva el foco en el estado y solo hace una petición adicional al activarlo. **Sigue:** tras publicar el commit elegido, verificar la carga normal en el smoke y revisar si la URL pública conserva el TTL y el ETag esperados.

- **Consultas simultáneas al mapa.** Las peticiones concurrentes de una misma instancia comparten una lectura a Neon y la preparación del JSON y ETag. Cada petición conserva su propia validación HTTP. Vitest comprueba que dos peticiones concurrentes hacen tres llamadas a PostgreSQL en vez de seis y que una falla permite volver a consultar. La optimización cubre concurrencia dentro de una instancia. **Sigue:** medir si la coincidencia de peticiones es frecuente en Vercel después de verificar el SHA publicado, antes de estimar ahorro operativo.

- **Orden estable en la respuesta territorial.** La consulta final de PostGIS ordena los complementos por tipo y código antes de construir el JSON. La prueba HTTP inserta dos complementos en orden inverso, verifica que aparezcan ordenados después de las 21 zonas incluidas y comprueba la respuesta 304 al repetir la petición. No cambia el límite espacial ni requiere migraciones. **Sigue:** comprobar el ETag y la transferencia del próximo build publicado con `Smoke de Vercel`.

- **Transferencia territorial en Vercel.** El flujo manual adjunta `transferencia-territorial.json` con estado, bytes de cuerpo, compresión, caché y ETag. La consulta directa a la URL pública actual obtuvo HTTP 200, 41.088 bytes gzip, `max-age=15` y `X-Vercel-Cache: MISS`. No había ETag, así que el diagnóstico omitió la petición condicional. El SHA de esa versión sigue sin confirmar. **Sigue:** repetir el flujo tras desplegar el commit elegido y comparar la revisión, los TTL y la respuesta condicional con la medición aislada.

- **Transferencia comprimida de la API territorial.** La prueba HTTP con Next.js y PostGIS aislado lee el cuerpo gzip sin descompresión automática, compara su tamaño con el JSON decodificado y verifica que el 304 sigue sin cuerpo. La [medición anterior](https://github.com/crazyturtleseven-arch/ciudad_inteligente/actions/runs/49016428216) registró 164.501 bytes decodificados para 22 zonas. El nuevo log muestra ambos tamaños. **Sigue:** después de publicar, verificar el SHA y repetir la medición en Vercel, cuya compresión y caché pueden diferir de Next.js en CI.

- **Medición HTTP con PostGIS aislado.** CI reutiliza el build de Next.js y una sola instancia PostGIS para las pruebas de integración. Inserta un complemento simulado, lee la respuesta 200 con 22 zonas y registra los bytes de JSON decodificado y los del 304. El login de lectura y su contraseña pertenecen al contenedor de prueba. La cifra de bytes no incluye compresión ni cabeceras HTTP. **Sigue:** contrastar el resultado con la transferencia de Vercel tras publicar el commit elegido y registrar el SHA verificado por el smoke.

- **Contrato de la respuesta territorial.** Vitest simula una lectura de PostgreSQL con un complemento y verifica las 21 zonas originales, la geometría adicional con su fuente y fecha, un ETag distinto y la respuesta 304 al revalidar. El [PR #105](https://github.com/crazyturtleseven-arch/ciudad_inteligente/pull/105) ya está integrado. En su [medición de PostGIS](https://github.com/crazyturtleseven-arch/ciudad_inteligente/actions/runs/48989627789), el escenario con tres complementos pasó de 117.225 a 9.778 bytes de JSON de filas. **Sigue:** probar el endpoint servido por Next.js contra PostGIS aislado y medir el cuerpo HTTP para 200 y 304. La prueba de contrato usa PostgreSQL simulado.

- **Volumen por proporción de complementos.** El benchmark de PostGIS usa los 21 polígonos incluidos y escenarios de 0, 3 y 21 complementos simulados. Mide el JSON de cada fila con atributos y geometría, además del tiempo orientativo de la ejecución en SQL. CI comprueba que las filas filtradas sean las complementarias. Los números no incluyen el protocolo de PostgreSQL, la consulta espacial completa, la serialización de la API ni la compresión HTTP. **Sigue:** instrumentar la ruta HTTP con PostGIS aislado para separar esos costos y verificar el impacto de extremo a extremo.

- **Reutilización de la referencia territorial.** Si Neon confirma que no hay geometrías complementarias, la API reutiliza el JSON y el ETag de la referencia incluidos en la instancia. La prueba verifica el mismo ETag con y sin Neon, conserva los TTL de cada modo y confirma que la lectura con Neon sigue ocurriendo. El cambio evita repetir trabajo en Node después de la consulta. **Sigue:** medir con complementos reales o representativos en una base aislada, incluyendo la consulta, la serialización y la respuesta al cliente.

- **Medición con geometrías del mapa.** PostGIS en CI toma los 21 polígonos locales y simula tres complementos con geometrías de distintos tamaños. El registro del job muestra filas, bytes de GeoJSON y tiempo de cada ejecución. La prueba comprueba que se conservan los tres complementos. Los tiempos son orientativos, sin control de calentamiento o latencia de red. **Sigue:** comparar escenarios con distintas proporciones de complementos y medir la consulta completa antes de extrapolar a Neon.

- **Medición del filtro territorial.** La prueba de PostGIS en CI compara un escenario sintético de cuatro geometrías publicadas e iguales en tamaño. Al omitir la que ya trae el mapa, espera tres filas y un 25 % menos de bytes de geometría GeoJSON. El log de PostGIS registra los conteos y bytes. La muestra no mide el cuerpo HTTP, la latencia ni el consumo real de Neon. **Sigue:** repetir con geometrías de tamaños representativos en una base aislada y documentar la diferencia de bytes y tiempos antes de estimar el ahorro operativo.

- **Geometrías de referencia.** La lectura territorial envía las 21 claves incluidas como parámetro. PostgreSQL filtra esas filas antes de simplificar y devolver sus geometrías, manteniendo el límite existente de la consulta y la prioridad de la referencia local. Se comprueban el parámetro, la respuesta pública y el ETag en CI. **Sigue:** medir filas y bytes en una base aislada con una mezcla representativa de geometrías incluidas y complementarias. El ahorro real depende de cuántas coincidencias tenga Neon.

- **Menos viajes a Neon para el mapa.** La ruta territorial agrupa el inicio de la transacción de solo lectura, el rol y el límite de tiempo en un envío. La consulta espacial sigue parametrizada. Vitest comprueba tres llamadas por lectura en vez de cinco, el ETag y la liberación de la conexión. GitHub Actions comprueba el rol, el modo de solo lectura y el límite de cuatro segundos en PostGIS aislado. El ahorro se mide en llamadas, sin una medición de latencia en producción. **Sigue:** medir el tiempo de la consulta con datos representativos en una base aislada y revisar las geometrías que ya están en el paquete local.

- **Accesos de Costo de vida.** La cabecera enlaza al presupuesto, la tabla del IPC y las referencias de Medellín. Playwright comprueba con Enter el salto al IPC y el foco de destino. Se usan enlaces HTML y la página continúa prerenderizada. **Sigue:** verificar los accesos y el CSV en la URL pública después de publicar el commit elegido. La ejecución de `Smoke de Vercel` y el registro de sus adjuntos siguen pendientes para ese despliegue.

- **Identificación de la versión comprobada.** El smoke guarda el SHA esperado y el observado de la portada junto con su URL y estado HTTP. CI verifica el caso en que ambos coinciden. La prueba focalizada en la URL pública registró HTTP 200, SHA esperado `dee8362f86ecfd6adfa7dc5dbc2aa429ae06d472` y SHA observado `null` porque faltaba el metadato. La prueba falló y conservó ese diagnóstico en el adjunto. **Sigue:** después de publicar, ejecutar `Smoke de Vercel` y conservar `revision-publicada.json` y `cabeceras-de-cache.json` para atribuir los resultados a la versión servida.

- **Verificación remota.** Se incorpora el flujo manual `Smoke de Vercel` para ejecutar las pruebas contra la URL pública, identificar el SHA esperado y conservar el informe HTML con las cabeceras por ruta. **Sigue:** una vez integrado y publicado el commit elegido, ejecutar el flujo desde Actions y registrar el enlace de la ejecución. Comparar con los 404 y los TTL observados en el despliegue anterior.

- **Evidencia por ruta.** El smoke de páginas y fichas compara las respuestas sin detenerse ante la primera discrepancia y adjunta el estado HTTP, `Cache-Control` y `X-Vercel-Cache`. La revisión de la URL pública confirmó `max-age=0` en `/` y `/mapa` y encontró HTTP 404 en `/zonas` y `/datos`. El commit público aún no está identificado. Después de publicar el commit elegido, repetir el smoke con ambos parámetros y guardar el informe HTML para comparar estados y caché.

- **Verificación de la versión pública.** La portada de `ciudad-inteligente-mocha.vercel.app` respondió HTTP 200 y `X-Vercel-Cache: HIT`. La prueba de humo focalizada falló porque la respuesta declara `max-age=0` y el criterio es `max-age=300`. El commit desplegado quedó sin identificar.
- **Trazabilidad del build.** Si Vercel proporciona `VERCEL_GIT_COMMIT_SHA`, el build publica ese SHA en el metadato `build-revision`. CI valida que coincida con su commit. Después del siguiente despliegue explícito, verificar el commit y las cabeceras con `SMOKE_BASE_URL` y `SMOKE_EXPECTED_COMMIT`. Si el nuevo build confirmado aún responde con `max-age=0`, revisar la configuración de caché en Vercel.

- **IPC.** Se actualizó el corte a noviembre de 2026 y se incorporó octubre como referencia. La tabla y el CSV muestran ambas tasas anuales y su diferencia en puntos porcentuales. Las fichas con IPC muestran la referencia nacional y el cambio entre cortes. [PR #86](https://github.com/crazyturtleseven-arch/ciudad_inteligente/pull/86) · [PR #87](https://github.com/crazyturtleseven-arch/ciudad_inteligente/pull/87) · [PR #88](https://github.com/crazyturtleseven-arch/ciudad_inteligente/pull/88) · [PR #89](https://github.com/crazyturtleseven-arch/ciudad_inteligente/pull/89)
- **Navegación y descargas.** Las fichas incorporan accesos a sus indicadores. El catálogo y el directorio enlazan a la consulta de ruido por punto de Bogotá. El catálogo también ofrece los CSV de IPC y ruido municipal. [PR #90](https://github.com/crazyturtleseven-arch/ciudad_inteligente/pull/90) · [PR #91](https://github.com/crazyturtleseven-arch/ciudad_inteligente/pull/91) · [PR #92](https://github.com/crazyturtleseven-arch/ciudad_inteligente/pull/92) · [PR #93](https://github.com/crazyturtleseven-arch/ciudad_inteligente/pull/93)
- **Esta entrega.** El catálogo HTML y JSON identifica los dos cortes del IPC desde el mismo conjunto de datos. Vitest comprueba el periodo en el inventario y Playwright lo comprueba en la página pública.
- **Siguiente paso de F9-01.** Tras la publicación explícita en Vercel, ejecutar la prueba de humo con `SMOKE_BASE_URL` y registrar la URL, el commit publicado, el resultado y las cabeceras de caché. La compilación en CI cubre el modo local. La publicación con los datos incluidos funciona sin credenciales de Neon.
- **Pendiente de fuentes.** F2-03 y F3-01 siguen sujetos a validar la licencia, clasificación y vigencia de los límites de barrios y veredas. La evidencia y el alcance actual están en [el catálogo de fuentes](docs/DATA_SOURCES.md).

## 11 de diciembre de 2026

- F9-01: al retirar un barrio de la comparación de ruido, el foco vuelve al buscador. Playwright cubre la retirada con Enter y la selección posterior de otro barrio.

## 10 de diciembre de 2026

- F9-01: el foco del teclado pasa al selector al añadir la tercera zona del comparador y vuelve al botón que la añadió al quitarla. La prueba de navegador activa ambos controles con Enter y verifica el foco resultante. `npm ci --prefer-offline --no-audit --fetch-retries=0 --fetch-timeout=30000 --verbose` no avanzó durante más de 22 minutos y se detuvo; para validar se reutilizó una instalación completa de un worktree hermano con el mismo origen, lockfile, versión de Node y versiones de paquetes, sin cambiar manifests ni lockfile. Pasaron `npm run typecheck`, ESLint focalizado, `npm run build` y la prueba E2E focalizada.

## 7 de diciembre de 2026

- F9-01: las filas del comparador enlazan a fichas del mapa sin precargar cada destino; la ficha se solicita al elegir una zona. Se añadió una prueba de Playwright para comprobar que no haya precarga y que el enlace siga abriendo la ficha. `npm ci --prefer-offline --no-audit --fetch-retries=0 --fetch-timeout=30000 --verbose` terminó correctamente sin cambiar el lockfile. El intento con revalidación normal mostró respuestas del registry de 30–55 s y se detuvo tras más de 12 minutos; la instalación desde la caché tomó unos 11 minutos. Pasaron `npm run lint`, `npm run typecheck`, `npm run build`, ESLint focalizado y la prueba E2E focalizada.
- F9-01: las selecciones de punto en los mapas de ciudad se pueden cancelar con Escape; el foco vuelve al control que inició la selección para continuar con teclado. Playwright cubre tanto la consulta de ruido como la búsqueda de estaciones sin añadir solicitudes ni dependencias.
- F9-01: las fichas de ciudad anuncian con una región de estado cuándo se está eligiendo un punto para consultar ruido o buscar paradas cercanas, e indican cómo completar la acción. Playwright comprueba el anuncio y su retirada al elegir el centro del mapa.
- F9-01: las respuestas territoriales que combinan Neon con la referencia local ahora incluyen ETag débil y admiten `If-None-Match`; una representación sin cambios devuelve 304 sin cuerpo y conserva la caché pública existente. Esto reduce la transferencia al revalidar, pero no evita la consulta a Neon. Una prueba unitaria simula la ruta con base de datos y verifica ambos estados.
- F9-01: las opciones interactivas del gráfico anual de población ahora anuncian su año y los valores de cada zona, incluido «Sin datos», con nombres y formato local para tecnologías de asistencia. Se verificó con Playwright que el nombre accesible incluya correctamente los tres territorios comparados; no añade consultas ni cambia la presentación visual.
- F9-01: se oscureció la tercera serie del gráfico anual para que las tres muestras de color alcancen contraste no textual WCAG de 3:1 sobre blanco. Playwright mide los colores CSS renderizados y verifica tanto el contraste como que las tres series sigan siendo distintas.
- F9-01: los enlaces repetidos del catálogo `/datos` ahora identifican el conjunto al que pertenecen y, en enlaces externos, avisan que abren una pestaña nueva. Se conserva el texto visible y la generación estática, sin añadir consultas ni dependencias.
- F9-01: al elegir el centro del mapa para consultar ruido o buscar paradas cercanas, el foco de teclado vuelve al control que inició la selección después de guardar el punto. Las pruebas de navegador activan el selector de centro con Enter y verifican el foco en ambos mapas.
- F9-01: si el navegador bloquea la copia de un enlace compartido, la alternativa para seleccionar el URL ahora se anuncia en la región viva, además de mostrarse en pantalla. Una prueba de Playwright simula el rechazo del portapapeles y comprueba el anuncio y el campo seleccionable; no añade consultas ni dependencias.

## 6 de diciembre de 2026

- F3-01: la cobertura del mapa identifica la referencia DANE–Medellín del contrato de 2020, enlaza sus metadatos y licencia CC BY-SA 4.0, y aclara que esa fecha no confirma una actualización vigente. La revisión de las capas POT 3/4 no encontró crédito/licencia en los metadatos de capa; la fecha observada en sus registros es de 2014. La alternativa catastral CC BY 4.0 aún carece de vigencia y clasificación institucional verificables. No se añadieron geometrías y F2-03/F3-01 siguen bloqueadas para barrios y veredas.
- Revalidación territorial en vivo: la ficha distrital de 2023 declara CC BY-SA 4.0, pero ofrece el producto como PDF y no una capa con códigos; CartografiaBase 9 sigue sin licencia/créditos y sus 332 registros no tienen valores en `vigencia_formacion`; el ítem catastral CC BY 4.0 confirma la licencia, no la clasificación ni la vigencia, y conserva la ambigüedad de 79 veredas y el duplicado `9011`. No se digitalizaron, recortaron ni publicaron geometrías. Como mejora funcional dentro de las geografías verificadas, el comparador local permitirá contrastar una tercera comuna/corregimiento con proyecciones y conteos existentes, conservando enlaces compartibles y CSV sin llamadas nuevas a servicios.

## 3 de diciembre de 2026

- F9-01: la ficha de Bogotá carga el archivo estático de TransMilenio (24 KB sin compresión) únicamente al activar la capa. Al volver a habilitarla, reutiliza los datos en memoria. Se mantienen la selección de estaciones cercanas y la consulta de ruido independiente. No requiere funciones, consultas a Neon ni variables nuevas.

## 2 de diciembre de 2026

- F9-01: se añadió una comprobación CI del manifiesto de Next.js para evitar que las páginas públicas locales y las 20 fichas de ciudad generadas pasen accidentalmente a renderizado bajo demanda. La verificación se ejecuta después del build y no requiere Vercel, Neon, credenciales ni datos territoriales adicionales.
- `/comparador` deja de leer `searchParams` en el servidor: la vista usa `useSearchParams` dentro de `Suspense`, por lo que su contenido local puede prerenderizarse y los enlaces compartidos siguen restaurando zonas, año y tasas en el cliente. Los parámetros repetidos, zonas no válidas o iguales conservan los mismos valores de respaldo. Se añadieron pruebas unitarias de esta resolución y se conservan las pruebas de navegador del flujo y los deep links.
- La capa OSM de transporte carga su referencia estática de 10 KB solo cuando se activa, y el navegador la reutiliza al volver a habilitarla. Playwright comprueba que no hay descarga al abrir el mapa y que la carga ocurre al solicitar la capa; el cambio no añade endpoints, funciones ni consultas a Neon.
- Se verificó otra capa oficial de barrios y veredas: 271 barrios y 61 veredas con `fecha_actualizacion` del 17 de diciembre de 2014; sus metadatos REST no identifican una licencia de reutilización. No reemplaza una fuente vigente y autorizada. El mapa mantiene los 21 límites licenciados de comunas y corregimientos y ofrece un enlace explícito al visor externo, sin copiar sus geometrías. F2-03/F3-01 continúan bloqueadas; evidencia en [fuentes de datos](docs/DATA_SOURCES.md).
- La evaluación geométrica local no habilitó el catastro: `make_valid` corrigió 8006 sin variación material de forma o área, pero la jerarquía deja entre 0,14% y 0,89% de las tres veredas revisadas fuera del corregimiento declarado, por encima del umbral estricto de 0,1%. Las dos filas de 9011 sí se pueden unir sin solapamiento, pero tampoco cumplen contención. No se inventaron recortes ni se publicaron polígonos; queda el visor externo como alternativa de consulta.

## 25 de noviembre de 2026

- F1 completada. El usuario aprobó el plan. Se verificaron fuentes, credenciales por operación y acceso de solo lectura a Neon.
- F2-01 completada. Next.js App Router, TypeScript estricto, Tailwind, ESLint, Vitest, Playwright y flujo de GitHub Actions. La instalación inicial desde copia limpia, sus pruebas y su build pasaron sin .env. La auditoría inicial motivó una actualización de Vitest a 4.1.12.
- F2-02 completada. Se verificó la URL directa de Neon en lectura. La migración se aplicó dos veces en una base PostgreSQL/PostGIS aislada, con prueba de privilegios, RLS, geometría, jerarquía, versión e índice espacial. Neon no recibió migraciones ni cargas.
- F2-03 validada técnicamente y bloqueada para publicación. La descarga de CartografiaBase preparó 322 borradores (249 barrios, 16 comunas, 5 corregimientos y 52 veredas) con 33 exclusiones revisadas; la segunda importación modificó cero filas. La licencia de CartografiaBase 9/10 no está confirmada. Catastro ofrece un servicio CC BY 4.0 verificable, pero quedan por confirmar vigencia, clasificación institucional y conciliación de códigos antes de reemplazar la fuente. F3-01 espera esa validación.
- Revisión final local aprobada con `npm run lint`, `npm run typecheck`, `npm test` (4 pruebas), `npm run build` y `npm run test:e2e` (1 prueba). La última instalación registró cero vulnerabilidades por npm audit. La configuración de CI se añadió al repositorio y queda pendiente de ejecución remota.

Al retomar, revisar [PLAN.md](PLAN.md), el [catálogo de fuentes](docs/DATA_SOURCES.md) y el estado de Git.

## Seguimiento de despliegue

Vercel queda en espera hasta revisar las variables y aprobar el despliegue. Se desactivaron los despliegues automáticos por Git. El comando npm run check:deployment resume la preparación de variables sin imprimir valores. La ficha del servicio catastral declara CC BY 4.0; al revalidar el 1 de diciembre de 2026, sus endpoints de metadatos y consultas sin geometría respondieron. No se importó ni persistió cartografía de ese servicio; solo se comparó en memoria la geometría de dos filas duplicadas. La cartografía de producción sigue pendiente.

## Mapa base y reutilización

- F3-00 completada. Se añadió /mapa con Leaflet, React Leaflet y OpenStreetMap. Busca por nombre, filtra por tipo y muestra fichas y fuentes para registros publicables.
- F2-03 y F3-01 conservan el bloqueo de publicación vectorial. El mapa base permanece disponible cuando el catálogo no devuelve límites publicados.
- Se confirmó que las fichas de división administrativa de 2023 enlazan productos PDF y no identifican CartografiaBase 9/10; la circular de 2026 establece el esquema general CC, pero no resuelve la licencia exacta ni la excepción de terceros para esas capas. El servicio alternativo de Catastro declara CC BY 4.0 y las capas 0–2 apuntan al mismo `serviceItemId`; sus conteos de atributos son 23 comunas/corregimientos, 271 barrios y 79 veredas. Quedan sin resolver la fecha/vigencia de sus polígonos, la clasificación de áreas institucionales, la conciliación de códigos y una fila duplicada de vereda con geometría distinta. No se importó ni persistió cartografía nueva; F2-03/F3-01 siguen bloqueadas. Evidencia y límites en [DATA_SOURCES.md](docs/DATA_SOURCES.md).
- La prueba focalizada del catálogo pasó (3 pruebas) y `git diff --check` pasó. ESLint y TypeScript no se pudieron completar porque `npm ci` no terminó y dejó dependencias incompletas.
- La API pasó una prueba real con PostGIS aislado. De tres geometrías de prueba, se devolvió únicamente la publicada con licencia. Pasaron ESLint, TypeScript, 4 pruebas de Vitest, 3 pruebas de Playwright y el build de producción.
- Despliegue de Vercel en espera. Se mantiene la lista de variables y verificaciones de producción del README.

## Sincronización territorial

- F8-00 completada. El CLI y el endpoint autenticado comparten un ejecutor que prepara borradores y registra conteos y resultados. La migración 002 crea la bitácora privada.
- Se verificaron la migración repetida, la autorización, la carrera, dos descargas reales (322 registros y luego cero cambios) y la recuperación de fallos de origen y escritura en PostGIS aislado.
- F8-01 conserva el programador externo y el panel administrativo. No se activaron tareas de producción. Vercel sigue en espera y F2-03 mantiene pendiente la licencia de los límites vectoriales.

## Panel de observabilidad

- F8-01 completada. El panel /admin muestra las 30 ejecuciones recientes con resultado y conteos. La API usa AUTH_SECRET para acceso de solo lectura, con caché desactivada. SYNC_SECRET sigue reservado para iniciar sincronizaciones.
- En la prueba HTTP con PostGIS aislado se comprobó el rechazo sin clave y la lectura autorizada de cuatro ejecuciones. Pasaron ESLint, TypeScript, 10 pruebas unitarias, 4 pruebas de navegador y build.
- F8-02 queda pendiente del entorno adecuado para programar la tarea. Vercel sigue en espera.

## Consulta pública sin cuentas

Se retiraron el panel y la API administrativa. La bitácora sigue en PostGIS y se consulta localmente con npm run geo:history. AUTH_SECRET dejó de ser una variable de la aplicación. SYNC_SECRET protege el endpoint de sincronización programable cuando se configure. La consulta pública de zonas no requiere credenciales.

## Referencia de población y trabajo previo al despliegue

F4-00 incorporó el producto vectorial DANE–Medellín de 2020 para 16 comunas y 5 corregimientos, bajo CC BY-SA 4.0. El mapa puede funcionar con esta referencia sin Neon y muestra una proyección anual con fuente y metodología. Se validaron 21 polígonos en PostGIS local y las cifras de Popular para dos años en el navegador. Los límites de barrios y veredas siguen pendientes de licencia.

El .env corresponde a producción. Las pruebas se hacen en entornos aislados. La revisión de variables y los cambios en Vercel se concentran cerca del cierre del proyecto, previa autorización de despliegue.

## Comparador de población

F6-00 añade /comparador. La pantalla usa la referencia oficial del contrato DANE–Medellín de 2020 y permite elegir dos comunas o corregimientos y un año entre 2018 y 2030. Presenta las dos proyecciones, la diferencia en habitantes y la fuente. El comparador de indicadores múltiples sigue en F6-02.

## Seguridad municipal

F4-05 añadió /seguridad con las siete conductas del consolidado anual SISC–MEData, 2003–2023. Se verificaron 147 filas y se añadió un comando reproducible de descarga. Las comparaciones son conteos municipales entre años consecutivos. La ingesta territorial de seguridad y las tasas quedan pendientes en F4-01.

## Transporte en el mapa

F4-06 añadió una capa opcional de OpenStreetMap, con 47 puntos de referencia, filtro por modo y descarga bajo ODbL. Se verificaron la descarga de Overpass, la conciliación de duplicados cercanos y el uso del filtro en navegador. La capa municipal y el análisis de accesibilidad de F4-02 siguen pendientes.

## Cercanía al transporte

F4-07 añadió una consulta local de las tres paradas más cercanas del modo seleccionado. Se elige un punto por clic o con el centro del mapa. Se verificaron el orden de distancias, las unidades, la posición del marcador y el recálculo al cambiar de modo. El resultado mide distancia en línea recta. Los recorridos y tiempos reales quedan pendientes.

## Resumen verificable de la zona

F6-03 añadió a la ficha la variación de la proyección poblacional y el conteo por modo de puntos OSM dentro del límite mostrado. La ficha enlaza la serie de seguridad municipal como cobertura independiente. El conjunto de entrada queda estructurado por zona, año y fuente. La vista funciona sin credenciales de IA. Se comprobaron ceros, datos faltantes y exclusión de puntos limítrofes con Vitest, y población, variación, paradas y enlaces en el navegador.

## Bibliotecas y parques por zona

F4-08 añadió 474 referencias con nombre de OpenStreetMap. La ficha agrupa bibliotecas y parques en secciones con nombres, enlaces, fecha de fuente y descarga ODbL. Se verificaron duplicados, bordes, descarga y cifras de Popular en el navegador. Los hospitales quedan pendientes de cotejo oficial debido a etiquetas problemáticas en la muestra OSM.

## Serie comparativa y fichas

El comparador permite desplegar la serie anual 2018–2030 de las dos zonas elegidas y abrir sus fichas directamente en el mapa. Los años sin proyección se muestran como Sin datos.

## Ruido por barrio en móvil

La ficha de la Comuna 9 muestra el ruido diurno y nocturno de Buenos Aires y de los demás barrios seleccionables, con enlace a la página del informe que contiene cada lectura. La integración disponible extiende la consulta a las 16 comunas; conserva como faltantes las lecturas no conciliadas o ambiguas. Se añadió una prueba de navegador a 375 px para verificar la ficha de Buenos Aires, su fuente y la ausencia de desplazamiento horizontal.

El directorio y las fichas usan datos locales versionados: no requieren claves ni lecturas de Neon para esta consulta. Así se mantiene esta función pública fuera de las cuotas de base de datos del plan gratuito.

## Ruido ambiental de Bogotá

Se verificaron los cuatro registros oficiales de Datos Abiertos y su licencia CC BY 4.0, la cobertura declarada y las capas diurnas y nocturnas para jornadas ordinarias y dominicales. Las consultas reales devolvieron bandas `rango` para un punto de prueba. Se documentó la diferencia entre la vigencia indicada por el servicio general y la indicada por sus capas. El endpoint sigue mostrando el ciclo 2018–2021, no valores puntuales, y no requiere credenciales ni Neon. Se añadieron pruebas para la selección de capas, bandas desconocidas y el flujo móvil.

## Acceso por teclado al contenido

Se añadió un enlace de salto visible al recibir el foco que lleva a un contenedor principal enfocable. Conserva la navegación pública sin cuentas ni variables y añade una prueba de navegador para Tab y Enter. Esta mejora forma parte de la validación final de accesibilidad F9-01.

## Caché de consultas fuera de Bogotá

Las coordenadas fuera del rectángulo de cobertura devuelven sin consultar el servicio oficial el estado fuera de cobertura y una cabecera pública cacheable. Así se evita gasto de CPU y tráfico repetido en Vercel sin requerir Neon ni credenciales adicionales.

## Caché de la referencia territorial

La respuesta de /api/territories mantiene 300 segundos en navegador y 86.400 segundos en CDN, tanto con referencia pública sin Neon como con datos complementarios de una conexión activa. Se añadieron pruebas unitarias para los dos TTL públicos y se conserva la respuesta corta ante fallos de Neon.

## Revalidación territorial ante fallos

Cuando Neon falla, /api/territories conserva brevemente una respuesta pública mientras revalida en segundo plano durante 300 segundos. Así se limita el volumen de reintentos ante caídas sin cambiar datos ni requerir credenciales adicionales.

## Smoke de caché territorial

La prueba pública release-smoke verifica ahora que /api/territories incluye caché de navegador de 300 segundos y caché compartida de 86.400 segundos. Esta comprobación protege el presupuesto de Vercel y confirma que la optimización se conserva en el build de publicación.

## Validación pública de despliegue

La comprobación pública separa configuración ausente, sintaxis inválida y protocolo no PostgreSQL sin conectar a Neon ni imprimir valores. Las pruebas unitarias cubren publicación sin base de datos y rechazo de formatos inválidos, mientras la versión completa conserva la comprobación de permisos existente.

## Cabeceras públicas de seguridad

Las rutas públicas incluyen bloqueo de incrustación, prevención de detección MIME, política de referencias y permisos mínimos para cámara y micrófono. La geolocalización se conserva para las funciones de cercanía del mapa.

## Identificación del servidor

Next.js deja de enviar X-Powered-By en las respuestas públicas. El smoke release verifica la ausencia de esa cabecera junto con el caché territorial.

## Foco visible por teclado

Se unificó el indicador de foco de enlaces, botones y controles de formulario con un contorno de alto contraste. Una prueba de navegador recorre la navegación con Tab y comprueba el foco del primer enlace; se conserva el funcionamiento local sin API ni conexión a Neon. Pasaron lint, typecheck, 32 pruebas unitarias, build y las 49 pruebas de navegador con un worker. La primera ejecución paralela tuvo cinco timeouts en pruebas existentes; las cinco pasaron al repetirlas serialmente. Es una mejora parcial de accesibilidad F9-01.

## Controles de zoom accesibles

Los mapas de Medellín y de ciudades usan controles de acercar y alejar con nombres en español para lectores de pantalla. Las pruebas de navegador comprueban que ambos botones estén disponibles en los dos mapas; no se añaden llamadas de red, credenciales ni consultas a Neon. Pasaron ESLint, TypeScript, 32 pruebas unitarias, build de producción y las 49 pruebas de Playwright con un worker.

## Regresión de diseño móvil

Se añadió una prueba de navegador que verifica a 375 px de ancho las rutas públicas de zonas, comparador, seguridad, ruido, costo de vida y directorio de ciudades. La prueba dirigida pasó con Chromium y un servidor local de desarrollo; no consulta fuentes externas ni requiere acceso a Neon. F9-01 sigue pendiente para las verificaciones de publicación y operación que requieren un entorno aprobado.

## Catálogo público de conjuntos

Se añadió `GET /api/catalog` para mostrar sin cuenta los conjuntos locales habilitados, su cobertura, licencia, corte y conteo. La respuesta no usa Neon ni credenciales y conserva caché pública de 300 segundos en navegador y 86.400 segundos en CDN. Las pruebas unitarias verifican los cinco conjuntos disponibles y sus cantidades. El ruido de Medellín conserva licencia `null` hasta completar su validación específica; el catálogo no presenta una licencia sin comprobar. El smoke público incluye la respuesta y sus TTL.

## Vista pública del catálogo

La ruta `/datos` presenta el catálogo existente como una página estática, enlazada desde la navegación del mapa. Expone cobertura, cantidad, corte disponible, procedencia y licencia verificada, y distingue el ruido de Medellín como pendiente de validación de licencia. Se genera desde los datos locales, sin solicitar la API ni invocar funciones de servidor o Neon por visita; el tráfico estático sigue sujeto al límite de transferencia de Vercel. Playwright comprueba su contenido y presentación móvil.

## Descubrimiento público

Se añadieron `/robots.txt` y `/sitemap.xml` para los recursos públicos y las fichas de ciudad. Ambos conservan caché de navegador por 300 segundos y caché compartida por 86.400 segundos, sin claves, Neon ni fuentes externas en tiempo de ejecución.

La prueba de humo valida los tipos de contenido y comprueba que las ubicaciones del sitemap sean absolutas, del mismo origen y no apunten a rutas de API. Pasaron el build de producción y las cinco pruebas de humo. Es una verificación adicional de F9-01; la validación completa de publicación y operación sigue pendiente.

## Límite de respuesta para ruido de Bogotá

Las consultas al servicio oficial del ruido solicitan como máximo dos entidades por capa y rechazan respuestas que superen el límite. Así se acota el procesamiento de puntos de borde sin cambiar la banda publicada ni añadir datos, llamadas a Neon o variables. Las pruebas verifican el límite en ambas jornadas y el tratamiento breve de respuestas no disponibles.

Pasaron las siete pruebas focalizadas, ESLint para la ruta y el test, TypeScript y el build de producción. La comprobación acotada del endpoint oficial con `resultRecordCount=2` agotó el timeout de 15 segundos; queda pendiente confirmar en vivo que el proveedor aplique ese parámetro.

## Reintentos acotados del ruido de Bogotá

Las respuestas temporalmente no disponibles del servicio reciben caché pública de 60 segundos en navegador y 300 segundos en CDN. Esto reduce reintentos iguales durante una interrupción sin cambiar la retención de resultados completos ni consultar Neon.

Pasaron las siete pruebas focalizadas, ESLint, TypeScript y el build de producción.

## Transparencia de cobertura territorial

Se revisaron las fuentes y evidencias existentes para no publicar geometrías de barrios o veredas sin cobertura, clasificación y vigencia comprobables. El conjunto DANE–Medellín de 2020 ofrece 21 límites de referencia (16 comunas y 5 corregimientos) bajo CC BY-SA 4.0; la consulta limitada de OSM no acreditó cobertura completa y la alternativa catastral CC BY 4.0 conserva los gaps documentados en `docs/DATA_SOURCES.md`. No se importó geometría nueva. /mapa ahora cuenta los límites disponibles por tipo y señala explícitamente los tipos sin límites publicados; el catálogo, README y limitaciones reflejan el alcance. F2-03/F3-01 siguen bloqueadas para barrios y veredas hasta completar la validación.

## Catálogo público estático

La API pública de `/api/catalog` quedó marcada como estática porque construye únicamente el inventario local incluido en la aplicación. Así puede servirse desde páginas estáticas y CDN sin ejecutar una función por visita, conserva caché de 300 segundos en navegador y 86.400 segundos compartida y no activa Neon ni credenciales. La prueba unitaria verifica tanto el modo estático como los TTL públicos.

## Cobertura del humo público

El smoke de publicación ahora verifica las cabeceras públicas de seguridad y la ausencia de `X-Powered-By` también en `/api/catalog`, además de la página principal y `/api/territories`. Esta comprobación protege que las rutas públicas locales conservan el mismo aislamiento y caché sin requerir Neon ni desplegar una versión de producción.

## Caché compartida de páginas públicas

Las rutas públicas principales conservan caché de navegador por 300 segundos y caché compartida por 86.400 segundos, con revalidación obsoleta por otros 86.400 segundos. Los recursos siguen siendo locales o verifican licencias antes de mostrarse; esta configuración reduce función/transferencia sin consultar Neon ni solicitar claves nuevas. Una prueba de humo verifica la cabecera en inicio, mapa, directorios, comparador, seguridad, ruido, costo de vida, ciudades y datos.

## Cobertura de fichas de ciudad

El smoke de publicación incluye ahora todas las rutas `/ciudades/<slug>` generadas desde el catálogo local. Cada ficha debe responder correctamente y conservar caché pública de navegador, CDN y revalidación obsoleta, sin hacer solicitudes externas ni requerir credenciales. Esto amplía F9-01 sin habilitar datos territoriales ni servicios no validados.

## Prerenderizado de datos públicos locales

Las páginas de ciudades, fichas de ciudad, costo de vida, seguridad y ruido quedaron marcadas como estáticas. Construyen sus vistas exclusivamente desde datos locales incluidos en la aplicación y no requieren Neon ni claves. El prerenderizado reduce ejecuciones y transferencia en Vercel, mientras las respuestas conservan caché pública y seguridad global.

## Precarga bajo demanda desde el mapa

La navegación principal de `/mapa` aplaza la precarga de sus destinos públicos hasta que la persona elige una ruta. Así se evita transferir datos y recursos de páginas que no visita, sin cambiar la navegación; una prueba de navegador comprueba que esos destinos no se precarguen y que `/datos` siga abriendo al seleccionarlo.

## Precarga de fichas desde el directorio de zonas

Los enlaces a las 21 fichas del mapa en `/zonas` ya no activan precargas antes de que la persona elija una. Esto evita transferir repetidamente datos de navegación para zonas que no visita y no cambia la apertura de la ficha seleccionada. La prueba de navegador comprueba que el mapa no se precargue y que la selección siga funcionando. Pasaron ESLint, TypeScript, 51 pruebas unitarias, build, 32 rutas estáticas y las 63 pruebas de navegador con un worker; la primera ejecución paralela tuvo dos fallos en pruebas no relacionadas, que pasaron al repetir la suite en serie.

## Indicador de página en la tabla de ruido

La tabla de ruido muestra la página actual y el total de páginas junto a los controles Anterior y Siguiente. Cada botón conserva el nombre visible y ahora indica qué región de resultados controla, y el indicador se anuncia al cambiar de página. La prueba de navegador verifica que el rango y la página coincidan al avanzar.

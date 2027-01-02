# Evaluador inteligente de barrios de Medellín

Propuesta del 25 de noviembre de 2026. Plan aprobado el 25 de noviembre de 2026.

## Producto y alcance

Plataforma pública en español colombiano para explorar y comparar barrios, comunas, corregimientos y veredas al decidir dónde vivir, estudiar, trabajar o emprender. La información se recoge y actualiza automáticamente. La primera entrega útil será un mapa con límites oficiales, buscador, capas municipales verificadas y fichas territoriales con fuente y fecha. Las ampliaciones incorporarán seguridad, movilidad, servicios, ambiente, noticias, percepción, indicadores y comparador.

Requisitos funcionales: inicio con buscador, resumen urbano y noticias; mapa con selección, leyendas, filtros temáticos y temporales, marcadores y mapas de calor sujetos a cobertura; fichas con históricos y fuentes; comparador de dos o más zonas con gráficos y explicación; noticias y eventos filtrables con enlaces originales; bitácora local con ejecuciones, cantidades y errores, y sincronización manual autenticada.

Requisitos no funcionales: acceso público anónimo, diseño adaptable y navegación por teclado, formatos `es-CO` y zona horaria `America/Bogota`, soporte futuro para otras ciudades, trazabilidad de registros, secretos de servidor, procesos reintentables e idempotentes, cuotas y retención configurables. Sin contrataciones de pago sin aprobación.

## Arquitectura propuesta

Un único proyecto Next.js App Router, React, TypeScript estricto y Tailwind. React Leaflet y OSM para el mapa, Turf.js para operaciones de presentación, PostGIS para operaciones espaciales autoritativas y Recharts para series y comparación. Node.js 20.20.2 y npm 10.8.2 están disponibles en el equipo. La fase de arranque fijará versiones compatibles y un archivo de bloqueo.

Rutas en `src/app`: inicio, mapa, barrios, comparador, y noticias. Route handlers para búsqueda, geometrías por área visible, fichas, indicadores, noticias, comparación y sincronización autorizada. Componentes de mapa con carga dinámica. Consultas de servidor paginadas y cacheadas, con agrupación de marcadores y geometrías de lectura simplificadas por nivel de zoom. El mapa obtiene teselas de OSM dentro de su política de uso.

Adaptadores por fuente en `src/services/sources`, validación Zod, Cheerio para HTML permitido y Playwright para extracción solo si resulta necesario y autorizado por la fuente. Flujo independiente del tráfico público: leer con límites y timeout, validar, normalizar, deduplicar, clasificar, asociar geografía, actualizar transaccionalmente, recalcular indicadores afectados y registrar resultados. Repositorios parametrizan SQL. Aplicar listas de hosts y rutas, límites de redirección y tamaño contra SSRF, sanitización de texto y enlaces externos, rate limiting y permisos por rol. Un ejecutor TypeScript ofrece CLI y puede invocarse mediante programador externo o endpoint firmado, con bloqueo por fuente, cursores y reintentos acotados.

## Diseño de datos

PostgreSQL en Neon. La conexión configurada usa pool y superó una lectura. PostGIS 3.6.4 está disponible en el servidor y su instalación pertenece a la primera migración tras la aprobación. Guardar SQL versionado en `db/migrations`; usar conexión directa para migrar. Separar roles de migración, ingesta y lectura, aplicar privilegios mínimos y RLS en tablas con visibilidad diferenciada. Probar el acceso con los roles efectivos.

| Conjunto | Identidad y relaciones |
| --- | --- |
| `cities`, `territories` | Ciudad por código oficial. Territorio por ciudad, tipo y código oficial. Padre cuando se pueda validar, con tipos comuna, corregimiento, barrio y vereda. Geometría multipolígono 4326 y revisión de fuente. |
| `data_sources`, `sync_jobs`, `sync_logs` | Fuente, URL, licencia, frecuencia y cobertura. Ejecución por lote con estado, intentos, cantidades, cursor, fechas y errores sanitizados. |
| `points_of_interest`, `transport_stations` | ID externo por fuente, tipo, geometría, territorio y fecha. Estación como subtipo de punto si el esquema verificado lo permite. |
| `population_statistics`, `crime_statistics`, `mobility_records`, `environmental_records`, `risk_zones` | Crear solo con contrato verificado. Observación por fuente, periodo, ámbito, métrica y unidad, estación o polígono cuando corresponda. Población por territorio y periodo solo con denominador oficial compatible. |
| `news_articles`, `events`, `social_reports` | URL canónica o ID de origen, fecha, tema, relación a evento, territorio mencionado y confianza. Conservar metadatos mínimos y enlaces. |
| `neighborhood_indicators`, `neighborhood_scores` | Territorio, periodo, cobertura, confianza y versión de fórmula. Guardar resultados base si su volumen lo justifica y calcular perfiles personalizados a partir de ellos. |

FK, restricciones de tipos y rangos, índices GiST para geometrías y B-tree para fuente, territorio y periodo. Validar geometrías y asignar puntos con `ST_Covers`, registrando candidatos ambiguos en bordes. Distancias geodésicas como proximidad en línea recta. Añadir registro de procedencia, identificador externo o huella estable, timestamps y periodos. Las sincronizaciones repetidas actualizan por clave estable y conservan el historial analítico por periodo. Medir tamaño, transferencia y cómputo antes de ampliar históricos.

## Tareas, dependencias y aceptación

Estados permitidos: PENDIENTE, EN PROGRESO, EN VALIDACIÓN, COMPLETADO y BLOQUEADO.

| ID | Tarea y subtareas | Depende de | Estado | Criterios y pruebas |
| --- | --- | --- | --- | --- |
| F1-01 | Inventario de Git, entorno y secretos | — | COMPLETADO | Comprobar exclusión de .env y presencia de Node/npm. |
| F1-02 | Pruebas acotadas de fuentes y credenciales, registro de límites | F1-01 | COMPLETADO | Registrar resultados incluidos fallos, contratos parciales y condiciones de habilitación. |
| F1-03 | Arquitectura, modelo, riesgos y plan | F1-02 | COMPLETADO | Plan y catálogo documentados en el repositorio. |
| F1-04 | Aprobar alcance y orden | F1-03 | COMPLETADO | Aprobación explícita antes de implementar. |
| F2-01 | Next.js, TypeScript estricto, Tailwind, ESLint, Vitest, Playwright y CI | F1-04 | COMPLETADO | Instalar con lockfile y ejecutar lint, tipos, pruebas y build desde clon limpio. |
| F2-02 | Neon directo, migraciones, PostGIS, roles, RLS y tablas de referencia | F2-01 | COMPLETADO | Migración repetible en entorno aislado. Pruebas de permisos, constraints y plan de consultas espaciales. |
| F2-03 | Importar GeoMedellín o una fuente territorial abierta equivalente y conciliar códigos, vigencia y jerarquías | F2-02 | BLOQUEADO | La licencia de CartografiaBase 9/10 no está vinculada a las fichas de 2023. Alternativa Catastro CC BY 4.0 verificada por `serviceItemId`; antes de importar/publicar, confirmar vigencia de geometrías, clasificación institucional, cruce de códigos, conteos por subtipo y resolver duplicado de vereda; probar dos importaciones idempotentes en PostGIS aislado. |
| F3-00 | Mapa base OSM y visualización de cartografía publicable | F2-02 | COMPLETADO | Mapa navegable sin datos, API de solo lectura, búsqueda, selección y fuente probadas con datos exclusivos de prueba. |
| F3-01 | Publicar la cartografía verificada en el mapa y las fichas | F2-03, F3-00 | BLOQUEADO | No exponer polígonos sin licencia y fuente vigentes. Al concluir F2-03, Playwright verifica móvil, teclado, clic en polígonos, búsqueda, estados vacíos y crédito/licencia visibles. |
| F3-02 | Capas, leyendas, marcadores y filtros; calor sujeto a cobertura | F3-01 | PENDIENTE | Pruebas de bbox, paginación, rendimiento y diversidad de capas; cada capa habilitada requiere fuente validada. |
| F4-00 | Referencia poblacional oficial para comunas y corregimientos | F3-00 | COMPLETADO | Validar la licencia, cotejar códigos, comprobar los 21 territorios y presentar la serie con su versión. |
| F4-05 | Serie municipal anual de seguridad | F1-02 | COMPLETADO | Verificar el consolidado MEData, validar filas y presentar cifras por año y conducta con fuente municipal. |
| F4-01 | Hurto, homicidio, otras categorías SISC y población | F2-03 | PENDIENTE | Confirmar contratos y licencias por recurso. Publicar agregados mensuales/anuales al nivel confirmado; probar denominadores y privacidad. |
| F4-06 | Capa de estaciones y paradas de OpenStreetMap | F3-00 | COMPLETADO | Validar la descarga, mostrar modos y procedencia, y comprobar el filtro y el foco del mapa. |
| F4-07 | Proximidad a paradas en línea recta | F4-06 | COMPLETADO | Elegir un punto, ordenar tres paradas del modo activo y comprobar las unidades y el cambio de filtro. |
| F4-08 | Bibliotecas y parques de OpenStreetMap | F6-03 | COMPLETADO | Validar descarga, nombrar y agrupar puntos por zona y conservar la fuente y su licencia. |
| F4-02 | Transporte y servicios municipales; ampliar con Overpass cuando responda | F2-03 | PENDIENTE | Validar estaciones, atributos y subtipos, prueba espacial en bordes y distinguir proximidad de rutas. |
| F4-03 | Ambiente, riesgos, zonas verdes, ruido y temperatura según fuente | F2-03 | PENDIENTE | Verificar capa, vigencia y licencia por amenaza. Mostrar mediciones por estación y alcance real; pruebas de faltantes. |
| F5-01 | GDELT, metadatos de noticias, eventos y clasificación por tema | F2-03 | PENDIENTE | Habilitar tras respuesta válida y muestra local. Probar canonicalización, duplicados, categorías y topónimos ambiguos. |
| F5-02 | Bluesky y evaluación de Meta, YouTube y TikTok | F2-03 | PENDIENTE | Habilitar cada fuente solo al verificar permisos, muestra y cuota. Probar referencias geográficas y preservar distinción entre publicaciones, noticias y hechos oficiales. |
| F6-00 | Comparar proyecciones poblacionales oficiales | F4-00 | COMPLETADO | Seleccionar dos zonas y un año, mostrar diferencia y fuente, sin cuentas ni base de datos. |
| F6-03 | Resumen territorial de datos verificados | F4-00, F4-06 | COMPLETADO | Mostrar proyecciones, variación y puntos de transporte con fuentes y límites de cobertura. |
| F6-01 | Metodología y cálculo de indicadores | F4-01, F4-02, F4-03 | PENDIENTE | Fórmulas, periodos y umbrales versionados. Probar ausencia, cero observado, confianza y nivel territorial. Percepción depende además de F5-02. |
| F6-02 | Comparador, históricos y perfiles | F3-01, F6-01 | PENDIENTE | Playwright valida dos o más barrios, perfiles estudiante, trabajador, familia, adulto mayor, emprendedor y personalizado. Mostrar contribuciones y faltantes. |
| F7-01 | Evaluación de NLP local y resúmenes con fuentes | F5-01 o F5-02 con muestra válida | PENDIENTE | Comparar reglas con Transformers.js en muestra etiquetada en español; medir precisión, memoria y latencia antes de activar. |
| F8-00 | Convocatoria autenticada y bitácora de ingesta territorial | F2-02 | COMPLETADO | Probar invocación, carrera, idempotencia y registro de errores. Solo guarda borradores. |
| F8-01 | Consulta local de la bitácora de GeoMedellín | F8-00 | COMPLETADO | Consultar historial con el rol de ingesta mediante CLI. La exploración pública no requiere cuenta. |
| F8-02 | Programador externo y activación de tareas | F8-00 | PENDIENTE | Configurar frecuencia, política de reintentos y seguimiento de cuotas en el entorno aprobado. |
| F9-01 | Accesibilidad, seguridad, carga, regresión y despliegue | F3–F8 para capacidades incluidas | EN VALIDACIÓN | CI verde, prueba de humo en entorno de despliegue, manual de operación y verificación del plan gratuito; la prueba E2E confirma que los destinos del menú principal del mapa no se precargan hasta seleccionarlos. [Cobertura verificada en `6665733`](https://github.com/crazyturtleseven-arch/ciudad_inteligente/commit/6665733e98750d2130da9f75f8f647878243d9f3). La limpieza de las búsquedas de zonas y barrios debe conservar el foco, reiniciar el listado/primera página y quedar cubierta por Playwright; **COMPLETADO** en `ce0dbd1`. El indicador de página del directorio de ruido debe exponerse y anunciar el cambio para tecnologías de asistencia; **COMPLETADO** en [PR #118](https://github.com/crazyturtleseven-arch/ciudad_inteligente/pull/118), con Playwright de paginación y ausencia de resultados. El respaldo manual de copiado debe mostrar un campo etiquetado, devolver el foco y seleccionar la URL al fallar el portapapeles; **COMPLETADO** en [PR #119](https://github.com/crazyturtleseven-arch/ciudad_inteligente/pull/119), con commit [491c9ed](https://github.com/crazyturtleseven-arch/ciudad_inteligente/commit/491c9ed018766f1064c22dce39556b84ea303825). El directorio nacional debe ofrecer el mismo patrón de limpieza accesible y probar el foco al restaurar resultados; **COMPLETADO** en el commit [0d4a3e0](https://github.com/crazyturtleseven-arch/ciudad_inteligente/commit/0d4a3e09d5d4d2f3f3d18ca0088af8c5f85765ae) y [PR #120](https://github.com/crazyturtleseven-arch/ciudad_inteligente/pull/120), creado por `sevencallturtle-ops`. Criterio local aprobado: lint, tipos, 53 pruebas, build, 32 rutas estáticas y prueba Playwright enfocada pasan; quedan pendientes CI remota y fusión. |

**Criterio F9-01 — respaldo de copia en comparador:** la prueba E2E debe confirmar el anuncio accesible, el enlace completo, el foco devuelto y la selección del texto para facilitar la copia manual. **Completado localmente** en [commit `0598f80`](https://github.com/crazyturtleseven-arch/ciudad_inteligente/commit/0598f80c0c63f4b7af7ae84aab5e8a950a76bee5) · [PR #121](https://github.com/crazyturtleseven-arch/ciudad_inteligente/pull/121); CI remota aprobada para [commit `90f098e`](https://github.com/crazyturtleseven-arch/ciudad_inteligente/commit/90f098e9d540318be800b15d68128c5abaa380de) ([ejecución](https://github.com/crazyturtleseven-arch/ciudad_inteligente/actions/runs/53237776813)); fusión pendiente.

## Entregas de datos por ciudad

1. **Medellín, ficha piloto de Buenos Aires — COMPLETADO.** La ficha del mapa muestra el ruido diurno y nocturno de los 17 barrios de la Comuna 9. Los nombres se concilian con el perfil territorial de la Alcaldía y cada lectura enlaza al informe del Área Metropolitana.
2. **Extender las fichas de Medellín — COMPLETADO para ruido.** Las fichas integran la consulta por barrio en las 16 comunas y conservan como faltantes las lecturas no conciliadas o ambiguas. Una prueba de navegador verifica Buenos Aires y la fuente en una pantalla de 375 px sin desbordamiento horizontal. La ampliación de seguridad, movilidad cotidiana y costo sigue pendiente; cada cifra debe indicar escala y cobertura.
3. **Bogotá — ruido COMPLETADO; seguridad por localidad pendiente.** Se verificaron los cuatro mapas estratégicos de ruido de la Secretaría Distrital de Ambiente, su licencia CC BY 4.0, las bandas, el área y el ciclo 2018–2021. La ficha consulta el punto seleccionado y mantiene visibles el periodo, la fuente y el alcance por bandas. La seguridad por localidad requiere una fuente y un periodo compatibles.
4. **Cali, Barranquilla, Cartagena y Bucaramanga.** Priorizar un dato útil por ciudad después de verificar su fuente, vigencia, licencia y nivel geográfico. Registrar qué fuentes se consultan sin credenciales y qué acceso requiere un proveedor. Pedir claves únicamente cuando una fuente concreta lo requiera.

La aceptación de cada entrega incluye abrir la zona desde el mapa, encontrar el dato sin salir de la ficha y comprobar en el navegador la cifra, la fecha, el alcance y la fuente. El build y las pruebas deben pasar antes de publicar. Vercel requiere un despliegue explícito.

## Metodología y control de entrega

Indicadores 0–100 únicamente con datos, periodo y fórmula verificables. Usar tasas por 100.000 habitantes cuando coincidan territorio y periodo poblacional. Documentar orientación, límites de normalización y cobertura; calibrar antes de publicar. Para la puntuación general, calcular media ponderada de indicadores comparables disponibles y mostrar el peso cubierto sobre el total, sujeto a un mínimo de cobertura validado. Conservar conteos oficiales, noticias y percepción con su procedencia. La percepción es una muestra de publicaciones, con confianza de clasificación y sin inferir el lugar de publicación a partir del texto.

Programación inicial: noticias y redes cada seis horas cuando exista acceso; seguridad y movilidad semanalmente; infraestructura mensualmente; ambiente según el productor; límites cuando cambien; recalcular tras la ingesta. Usar frecuencia real y cuotas para ajustar cada intervalo.

En cada fase ejecutar Vitest, ESLint, TypeScript y build; Playwright desde F3 para flujos y desde F2 para el arranque. Pruebas unitarias con fixtures, integración con PostgreSQL/PostGIS aislado y pruebas en vivo separadas con solicitudes acotadas. Registrar fallos y comandos en PROGRESS.md. Antes de cada tarea revisar dependencias y estado, marcar EN PROGRESO, validar aceptación, actualizar documentación y marcar COMPLETADO. Documentar y someter a aprobación cambios importantes de alcance, arquitectura o costo.

## Riesgos y mitigación

- Disponibilidad o cuota externa: conservar último lote válido con fecha, deshabilitar capas sin cobertura y reintentar dentro de presupuesto.
- Capas territoriales con versiones distintas: cotejar tipologías y jerarquía; las cifras de respuesta incluyen todos los subtipos y requieren conciliación.
- Granularidad desigual o subregistro: mostrar el ámbito original, cohortes comparables y celdas suprimidas; ausencia de registro se muestra como dato faltante.
- Licencias y privacidad: conservar atribución y derechos por recurso; publicar agregados de seguridad, metadatos de noticias y señales sociales mínimas.
- Quota de Neon y latencia en frío: medir tamaño y carga, cachear lecturas, simplificar geometrías y definir retención antes de ampliar ingesta.
- Meta, TikTok, Reddit y modelos externos: capacidades opcionales; Reddit queda como punto de extensión futuro. El mapa y las fichas funcionan con fuentes oficiales verificadas.

Inventario técnico y resultados de red en [Fuentes de datos](docs/DATA_SOURCES.md).

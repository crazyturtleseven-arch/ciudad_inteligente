\set ON_ERROR_STOP on
BEGIN;
INSERT INTO ciudad.cities (divipola, name) VALUES ('05001', 'Medellín');
INSERT INTO ciudad.data_sources (key, name, url)
VALUES ('fixture', 'Fuente de prueba', 'https://example.com');

SET LOCAL ROLE ciudad_ingest;
INSERT INTO ciudad.geo_sync_runs (id, started_at, trigger, outcome, matched, excluded, changed)
VALUES ('00000000-0000-0000-0000-000000000001', clock_timestamp(), 'cli', 'ok', 1, 0, 1);

DO $sync$
BEGIN
  BEGIN
    INSERT INTO ciudad.geo_sync_runs (id, started_at, trigger, outcome, matched, excluded, changed)
    VALUES ('00000000-0000-0000-0000-000000000002', clock_timestamp(), 'cli', 'write_error', 1, 0, 1);
    RAISE EXCEPTION 'La bitácora aceptó cambios con un error';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;
END
$sync$;

INSERT INTO ciudad.territories (city_code, kind, code, name, source_key, geometry, published)
VALUES
  ('05001', 'comuna', '01', 'Mapa de prueba', 'fixture',
   public.ST_Multi(public.ST_MakeEnvelope(-76, 6, -75, 7, 4326)), true),
  ('05001', 'comuna', '02', 'Borrador de prueba', 'fixture',
   public.ST_Multi(public.ST_MakeEnvelope(-76, 6, -75, 7, 4326)), false);

DO $test$
BEGIN
  BEGIN
    INSERT INTO ciudad.territories (city_code, kind, code, name, parent_kind, parent_code, source_key, geometry)
    VALUES ('05001', 'barrio', '0101', 'Barrio', 'comuna', '99', 'fixture',
            public.ST_Multi(public.ST_MakeEnvelope(-76, 6, -75, 7, 4326)));
    RAISE EXCEPTION 'Se aceptó un padre inexistente';
  EXCEPTION WHEN foreign_key_violation THEN
    NULL;
  END;

  BEGIN
    INSERT INTO ciudad.territories (city_code, kind, code, name, source_key, geometry)
    VALUES ('05001', 'comuna', '03', 'Vacío', 'fixture',
      public.ST_GeomFromText('MULTIPOLYGON EMPTY', 4326));
    RAISE EXCEPTION 'Se aceptó una geometría vacía';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;

  BEGIN
    DELETE FROM ciudad.territories WHERE code = '02';
    RAISE EXCEPTION 'El rol de ingesta pudo borrar';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END
$test$;

INSERT INTO ciudad.territories (city_code, kind, code, name, source_key, geometry)
SELECT '05001', 'vereda', 'fixture-' || i, 'Borrador de prueba', 'fixture',
       public.ST_Multi(public.ST_MakeEnvelope(
         -80 + i * 0.001, 1, -80 + i * 0.001 + 0.0001, 1.0001, 4326
       ))
FROM generate_series(1, 2000) AS fixture(i);
RESET ROLE;
ANALYZE ciudad.territories;
SET LOCAL ROLE ciudad_reader;
SET LOCAL enable_seqscan = off;
DO $test$
BEGIN
  BEGIN
    PERFORM * FROM ciudad.geo_sync_runs;
    RAISE EXCEPTION 'El lector público pudo ver la bitácora';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
  IF (SELECT count(*) FROM ciudad.territories) <> 1 THEN
    RAISE EXCEPTION 'RLS no filtró el borrador';
  END IF;

  BEGIN
    UPDATE ciudad.territories SET name = 'No permitido' WHERE code = '01';
    RAISE EXCEPTION 'El rol de lectura pudo modificar territorios';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  IF (SELECT count(*) FROM ciudad.territories_in_bounds('05001', -76, 6, -75, 7)) <> 1
     OR EXISTS (SELECT FROM ciudad.territories_in_bounds('05001', -70, 0, -69, 1)) THEN
    RAISE EXCEPTION 'La consulta espacial devolvió un territorio fuera de cobertura o un borrador';
  END IF;
  IF EXISTS (
    SELECT FROM ciudad.territories_in_bounds('05001', -76, 6, -75, 7) AS t
    WHERE (t.kind || ':' || t.code) <> ALL(ARRAY['comuna:01']::text[])
  ) OR NOT EXISTS (
    SELECT FROM ciudad.territories_in_bounds('05001', -76, 6, -75, 7) AS t
    WHERE (t.kind || ':' || t.code) <> ALL(ARRAY['corregimiento:01']::text[])
  ) THEN
    RAISE EXCEPTION 'La exclusión debe coincidir por tipo y código';
  END IF;
END
$test$;
RESET ROLE;

DO $test$
DECLARE
  spatial_plan json;
BEGIN
  EXECUTE 'EXPLAIN (FORMAT JSON) SELECT code FROM ciudad.territories
    WHERE city_code = ''05001'' AND published
      AND geometry OPERATOR(public.&&) public.ST_MakeEnvelope(-76, 6, -75, 7, 4326)
    ORDER BY kind, code LIMIT 500' INTO spatial_plan;
  IF spatial_plan::text NOT LIKE '%territories_geometry_gist%' THEN
    RAISE EXCEPTION 'La consulta de ventana no usa el índice GiST: %', spatial_plan;
  END IF;

  IF (SELECT count(*) FROM ciudad.schema_migrations WHERE version IN (1,2)) <> 2 THEN
    RAISE EXCEPTION 'Las migraciones no están registradas una sola vez';
  END IF;
END
$test$;
-- Escenario controlado: una geometría incluida y tres complementarias publicadas.
UPDATE ciudad.data_sources SET license_url = 'https://example.com/license' WHERE key = 'fixture';
INSERT INTO ciudad.territories (city_code, kind, code, name, source_key, geometry, published)
SELECT '05001', 'comuna', code, 'Complemento de prueba', 'fixture',
       public.ST_Multi(public.ST_MakeEnvelope(-76, 6, -75, 7, 4326)), true
FROM (VALUES ('91'), ('92'), ('93')) AS fixture(code);

SET LOCAL ROLE ciudad_reader;
DO $payload$
DECLARE
  before_rows integer;
  after_rows integer;
  before_bytes bigint;
  after_bytes bigint;
BEGIN
  WITH candidates AS (
    SELECT t.kind, t.code, t.geometry
    FROM ciudad.territories_in_bounds('05001', -76, 6, -75, 7) AS t
    JOIN ciudad.data_sources AS s ON s.key = t.source_key
    WHERE t.published AND s.license_url IS NOT NULL
  ), measurements AS (
    SELECT 'before' AS scenario, count(*) AS rows,
           sum(octet_length(public.ST_AsGeoJSON(public.ST_SimplifyPreserveTopology(geometry, 0.00008)))) AS bytes
    FROM candidates
    UNION ALL
    SELECT 'after', count(*),
           sum(octet_length(public.ST_AsGeoJSON(public.ST_SimplifyPreserveTopology(geometry, 0.00008))))
    FROM candidates
    WHERE (kind || ':' || code) <> ALL(ARRAY['comuna:01']::text[])
  )
  SELECT max(rows) FILTER (WHERE scenario = 'before'), max(rows) FILTER (WHERE scenario = 'after'),
         max(bytes) FILTER (WHERE scenario = 'before'), max(bytes) FILTER (WHERE scenario = 'after')
  INTO before_rows, after_rows, before_bytes, after_bytes
  FROM measurements;

  IF before_rows <> 4 OR after_rows <> 3 OR after_bytes * 4 IS DISTINCT FROM before_bytes * 3 THEN
    RAISE EXCEPTION 'Medición inesperada: % a % filas, % a % bytes', before_rows, after_rows, before_bytes, after_bytes;
  END IF;
  RAISE NOTICE 'GeoJSON de geometrías, escenario sintético: % a % filas, % a % bytes', before_rows, after_rows, before_bytes, after_bytes;
END
$payload$;
ROLLBACK;
\echo Permisos, RLS, integridad, índice espacial, versión y volumen de geometría verificados.

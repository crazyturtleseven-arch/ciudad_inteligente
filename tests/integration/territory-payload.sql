\set ON_ERROR_STOP on
BEGIN;

CREATE TEMP TABLE payload_reference AS
SELECT feature->'properties'->>'kind' || ':' || (feature->'properties'->>'code') AS key,
       public.ST_GeomFromGeoJSON(feature->'geometry') AS geometry
FROM jsonb_array_elements(pg_read_file('/tmp/ciudad-population-reference.json')::jsonb->'features') AS feature;

-- Simulate additional rows using three polygons of different sizes from the bundle.
CREATE TEMP TABLE payload_candidates AS
SELECT key, geometry FROM payload_reference
UNION ALL
SELECT 'fixture:' || key, geometry FROM payload_reference
WHERE key IN ('comuna:01', 'comuna:14', 'corregimiento:50');

\timing on
CREATE TEMP TABLE payload_before AS
SELECT count(*) AS rows,
       sum(octet_length(public.ST_AsGeoJSON(public.ST_SimplifyPreserveTopology(geometry, 0.00008)))) AS bytes
FROM payload_candidates;

CREATE TEMP TABLE payload_after AS
SELECT count(*) AS rows,
       sum(octet_length(public.ST_AsGeoJSON(public.ST_SimplifyPreserveTopology(geometry, 0.00008)))) AS bytes
FROM payload_candidates
WHERE key <> ALL(ARRAY(SELECT key FROM payload_reference));
\timing off

DO $test$
DECLARE
  baseline record;
  filtered record;
BEGIN
  SELECT * INTO baseline FROM payload_before;
  SELECT * INTO filtered FROM payload_after;
  IF baseline.rows <> 24 OR filtered.rows <> 3 OR filtered.bytes >= baseline.bytes THEN
    RAISE EXCEPTION 'El escenario no produjo las filas y el ahorro esperados';
  END IF;
  RAISE NOTICE 'GeoJSON del paquete local: % a % filas, % a % bytes',
    baseline.rows, filtered.rows, baseline.bytes, filtered.bytes;
END
$test$;

ROLLBACK;

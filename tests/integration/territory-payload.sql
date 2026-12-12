\set ON_ERROR_STOP on
BEGIN;

CREATE TEMP TABLE payload_reference AS
SELECT feature->'properties'->>'kind' || ':' || (feature->'properties'->>'code') AS key,
       feature->'properties'->>'code' AS code,
       feature->'properties'->>'kind' AS kind,
       feature->'properties'->>'name' AS name,
       feature->'properties'->>'sourceName' AS "sourceName",
       feature->'properties'->>'sourceUrl' AS "sourceUrl",
       feature->'properties'->>'licenseUrl' AS "licenseUrl",
       feature->'properties'->>'updatedAt' AS "updatedAt",
       public.ST_GeomFromGeoJSON(feature->'geometry') AS geometry
FROM jsonb_array_elements(pg_read_file('/tmp/ciudad-population-reference.json')::jsonb->'features') AS feature;

-- Los complementos simulados reutilizan polígonos, pero tienen códigos distintos.
CREATE TEMP VIEW payload_candidates AS
SELECT 0 AS extra_order, * FROM payload_reference
UNION ALL
SELECT row_number() OVER (ORDER BY key), kind || ':fixture-' || code, 'fixture-' || code, kind, name,
       "sourceName", "sourceUrl", "licenseUrl", "updatedAt", geometry
FROM payload_reference;

CREATE TEMP VIEW payload_rows AS
SELECT extra_order, key,
       row_to_json(row_data) AS data
FROM payload_candidates
CROSS JOIN LATERAL (
  SELECT code, name, kind, "sourceName", "sourceUrl", "licenseUrl", "updatedAt",
         public.ST_AsGeoJSON(public.ST_SimplifyPreserveTopology(geometry, 0.00008))::json AS geometry
) AS row_data;

DO $test$
DECLARE
  baseline record;
  filtered record;
  extras integer;
  started_at timestamptz;
  baseline_ms numeric;
  filtered_ms numeric;
BEGIN
  FOREACH extras IN ARRAY ARRAY[0, 3, 21] LOOP
    started_at := clock_timestamp();
    SELECT count(*) AS rows, coalesce(sum(octet_length(data::text)), 0) AS bytes
    INTO baseline FROM payload_rows WHERE extra_order <= extras;
    baseline_ms := extract(epoch FROM clock_timestamp() - started_at) * 1000;

    started_at := clock_timestamp();
    SELECT count(*) AS rows, coalesce(sum(octet_length(data::text)), 0) AS bytes
    INTO filtered FROM payload_rows
    WHERE extra_order <= extras AND key <> ALL(ARRAY(SELECT key FROM payload_reference));
    filtered_ms := extract(epoch FROM clock_timestamp() - started_at) * 1000;

    IF baseline.rows <> 21 + extras OR filtered.rows <> extras OR filtered.bytes >= baseline.bytes THEN
      RAISE EXCEPTION 'Volumen inesperado para % complementos', extras;
    END IF;
    RAISE NOTICE 'JSON de filas (% complementos): % a % filas, % a % bytes, % a % ms',
      extras, baseline.rows, filtered.rows, baseline.bytes, filtered.bytes,
      round(baseline_ms, 3), round(filtered_ms, 3);
  END LOOP;
END
$test$;

ROLLBACK;

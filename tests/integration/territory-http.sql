\set ON_ERROR_STOP on

CREATE ROLE ciudad_ci_reader LOGIN PASSWORD 'local-ci-reader';
GRANT ciudad_reader TO ciudad_ci_reader;
INSERT INTO ciudad.cities (divipola, name) VALUES ('05001', 'Medellín');
INSERT INTO ciudad.data_sources (key, name, url, license_url)
VALUES ('http-fixture', 'Fuente HTTP de prueba', 'https://example.com/source', 'https://example.com/license');
INSERT INTO ciudad.territories (city_code, kind, code, name, source_key, geometry, published)
VALUES ('05001', 'barrio', 'http-fixture', 'Complemento HTTP de prueba', 'http-fixture',
        public.ST_Multi(public.ST_MakeEnvelope(-75.58, 6.24, -75.57, 6.25, 4326)), true);

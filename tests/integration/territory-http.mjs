import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout } from "node:timers/promises";
import { gunzipSync } from "node:zlib";
import { readHttpBody } from "./read-http-body.mjs";

const origin = "http://127.0.0.1:3191";
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", "3191"], {
  stdio: "inherit",
});

try {
  const deadline = Date.now() + 30_000;
  while (true) {
    const ready = await fetch(origin, { signal: AbortSignal.timeout(1_000) })
      .then((response) => response.ok, () => false);
    if (ready) break;
    assert.ok(server.exitCode === null && Date.now() < deadline, "Next.js no quedó disponible.");
    await setTimeout(250);
  }

  const endpoint = origin + "/api/territories";
  const first = await readHttpBody(endpoint, { "Accept-Encoding": "gzip" });
  assert.equal(first.status, 200);
  assert.equal(first.headers["content-encoding"], "gzip");
  const body = gunzipSync(first.body);
  assert.ok(first.body.length < body.length, "La compresión debe reducir el cuerpo territorial.");
  const { features } = JSON.parse(body.toString("utf8"));
  assert.equal(features.length, 23);
  const extras = features.slice(-2);
  assert.deepEqual(extras.map(({ properties }) => properties.code), ["http-fixture-1", "http-fixture-2"]);
  const [complement] = extras;
  assert.equal(complement?.properties.sourceUrl, "https://example.com/source");
  assert.ok(["Polygon", "MultiPolygon"].includes(complement.geometry.type));
  assert.ok(complement.geometry.coordinates.length > 0);

  const etag = first.headers.etag;
  assert.match(etag ?? "", /^W\/"[a-f0-9]{64}"$/);
  const second = await readHttpBody(endpoint, { "Accept-Encoding": "gzip", "If-None-Match": etag });
  assert.equal(second.status, 304);
  assert.equal(second.headers.etag, etag);
  assert.equal(second.body.length, 0);
  console.log(`API territorial HTTP · 200: ${first.body.length} bytes gzip, ${body.length} bytes de JSON · 304: ${second.body.length} bytes`);
} finally {
  server.kill();
}

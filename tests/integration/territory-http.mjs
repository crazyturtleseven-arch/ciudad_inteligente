import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout } from "node:timers/promises";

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
  const first = await fetch(endpoint, { signal: AbortSignal.timeout(10_000) });
  assert.equal(first.status, 200);
  const body = await first.text();
  const { features } = JSON.parse(body);
  assert.equal(features.length, 22);
  const complement = features.find(({ properties }) => properties.code === "http-fixture");
  assert.equal(complement?.properties.sourceUrl, "https://example.com/source");
  assert.ok(["Polygon", "MultiPolygon"].includes(complement.geometry.type));
  assert.ok(complement.geometry.coordinates.length > 0);

  const etag = first.headers.get("etag");
  assert.match(etag ?? "", /^W\/"[a-f0-9]{64}"$/);
  const second = await fetch(endpoint, {
    headers: { "If-None-Match": etag },
    signal: AbortSignal.timeout(10_000),
  });
  assert.equal(second.status, 304);
  assert.equal(second.headers.get("etag"), etag);
  const unchanged = await second.text();
  assert.equal(unchanged, "");
  console.log(`API territorial HTTP · 200: ${Buffer.byteLength(body)} bytes de JSON · 304: ${Buffer.byteLength(unchanged)} bytes`);
} finally {
  server.kill();
}

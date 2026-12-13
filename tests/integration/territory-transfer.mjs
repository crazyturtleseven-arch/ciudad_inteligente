import { readHttpBody } from "./read-http-body.mjs";

const endpoint = new URL("/api/territories", process.env.SMOKE_BASE_URL);
const acceptGzip = { "Accept-Encoding": "gzip" };
const first = await readHttpBody(endpoint, acceptGzip);
const etag = first.headers.etag;
const conditional = first.status === 200 && etag
  ? await readHttpBody(endpoint, { ...acceptGzip, "If-None-Match": etag })
  : null;

function summarize(response) {
  return {
    status: response.status,
    bodyBytes: response.body.length,
    contentEncoding: response.headers["content-encoding"] ?? "identity",
    cacheControl: response.headers["cache-control"] ?? null,
    vercelCache: response.headers["x-vercel-cache"] ?? null,
    etag: response.headers.etag ?? null,
  };
}

console.log(JSON.stringify({
  url: endpoint.href,
  expectedCommit: process.env.SMOKE_EXPECTED_COMMIT ?? null,
  first: summarize(first),
  conditional: conditional ? summarize(conditional) : null,
}, null, 2));

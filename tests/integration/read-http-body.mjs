import { get as getHttp } from "node:http";
import { get as getHttps } from "node:https";

export async function readHttpBody(url, headers) {
  const target = new URL(url);
  const get = target.protocol === "https:" ? getHttps : getHttp;
  const response = await new Promise((resolve, reject) => {
    get(target, { headers, signal: AbortSignal.timeout(10_000) }, resolve).once("error", reject);
  });
  const chunks = [];
  for await (const chunk of response) chunks.push(chunk);
  return { status: response.statusCode, headers: response.headers, body: Buffer.concat(chunks) };
}

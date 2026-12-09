/**
 * Cloudflare Workers entry.
 *
 * - Static files (dist/public) are served by Workers static assets first.
 * - /img redirects to wsrv.nl for the resized WebP (no sharp on Workers).
 * - Everything else goes to the Express app through Node HTTP compat.
 * - affiliates.json / email-subscribers.json live in KV (binding WK_DATA);
 *   the Printful catalog is read from a KV snapshot (key catalog:v1).
 */
import { env } from "cloudflare:workers";
import { handleAsNodeRequest } from "cloudflare:node";
import { createServer } from "node:http";
import { setDocStore } from "../_core/docStore";
import { setTemplateLoader } from "../_core/seo";
import { setCatalogSnapshotLoader, type CatalogSnapshot } from "../_core/printful";
import { parseImageRequest } from "../_core/images";
import { createWorkerApp } from "./app";

type Env = {
  WK_DATA: KVNamespace;
  ASSETS: Fetcher;
};
const bindings = env as unknown as Env;

const DOC_PREFIX = "doc:";
const CATALOG_KEY = "catalog:v1";

setDocStore({
  async read(name) {
    return bindings.WK_DATA.get(DOC_PREFIX + name);
  },
  async write(name, text) {
    await bindings.WK_DATA.put(DOC_PREFIX + name, text);
  },
});

setCatalogSnapshotLoader(() =>
  bindings.WK_DATA.get<CatalogSnapshot>(CATALOG_KEY, { type: "json", cacheTtl: 300 })
);

setTemplateLoader(async () => {
  const res = await bindings.ASSETS.fetch("https://assets.invalid/index.html");
  if (!res.ok) throw new Error(`index.html: HTTP ${res.status}`);
  return res.text();
});

const PORT = 8080;
const server = createServer(createWorkerApp());
server.listen(PORT);

/**
 * wsrv.nl refuses requests that come from Workers (HTTP 403), so the Worker
 * points the browser at wsrv.nl directly: same resized WebP, no CPU here.
 * After the domain moves to Cloudflare, Image Transformations can replace it.
 */
function resizedImage(request: Request) {
  const url = new URL(request.url);
  const parsed = parseImageRequest(Object.fromEntries(url.searchParams) as never);
  if (!parsed) return new Response("Bad image", { status: 400 });
  const service = `https://wsrv.nl/?url=${encodeURIComponent(parsed.src)}&w=${parsed.width}&output=webp&q=80&we`;
  return new Response(null, {
    status: 302,
    headers: { Location: service, "Cache-Control": "public, max-age=86400" },
  });
}

export default {
  async fetch(request: Request, _env: Env, ctx: ExecutionContext) {
    const url = new URL(request.url);
    if (url.pathname === "/img" && request.method === "GET")
      return resizedImage(request);
    return handleAsNodeRequest(PORT, request, _env, ctx);
  },
} satisfies ExportedHandler<Env>;

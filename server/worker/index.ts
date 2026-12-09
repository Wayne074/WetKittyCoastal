/**
 * Cloudflare Workers entry.
 *
 * - Static files (dist/public) are served by Workers static assets first.
 * - /img redirects to wsrv.nl for the resized WebP (no sharp on Workers).
 * - Everything else goes to the Express app through Node HTTP compat.
 * - affiliates.json / email-subscribers.json live in KV (binding WK_DATA);
 *   the Printful catalog is read from a KV snapshot (key catalog:v1).
 */
import "../_core/liveDefaults";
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
  CF_VERSION_METADATA?: { id: string };
};
const bindings = env as unknown as Env;

const DOC_PREFIX = "doc:";
const CATALOG_KEY = "catalog:v1";
const CATALOG_VERSION_KEY = "catalog:version";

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

/**
 * Free plan: 10 ms CPU per request. Catalog answers and public page HTML are
 * the same for every shopper; building them (catalog parse + serialise) is
 * most of the CPU. So they are cached: in this isolate's memory, and in KV
 * (shared by all isolates) under the current deploy + catalog snapshot, so a
 * new deploy or a new snapshot starts fresh. Only GETs, only 200s, only
 * responses that set no cookie; never affiliate/admin pages or other APIs.
 */
const CATALOG_PROCS = /^commerce\.(products\.(summary|byHandle|list)|collections\.(list|byHandle))$/;
const MEMORY_MS = 5 * 60 * 1000;
const MEMORY_MAX = 300;
const KV_TTL_S = 7 * 24 * 3600;
type Cached = { body: string; headers: [string, string][] };
const memory = new Map<string, { at: number; value: Cached }>();

function cacheKind(url: URL, request: Request): "api" | "page" | null {
  if (request.method !== "GET") return null;
  if (url.pathname.startsWith("/api/trpc/")) {
    const procs = decodeURIComponent(url.pathname.slice("/api/trpc/".length)).split(",");
    return procs.every(p => CATALOG_PROCS.test(p)) ? "api" : null;
  }
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/affiliates")) return null;
  if (url.search) return null; // ?ref=, search queries, tracking params
  return "page";
}

async function cacheVersion() {
  const catalog = (await bindings.WK_DATA.get(CATALOG_VERSION_KEY, { cacheTtl: 60 })) ?? "none";
  return `${bindings.CF_VERSION_METADATA?.id ?? "dev"}:${catalog}`;
}

function toResponse(value: Cached, state: string) {
  return new Response(value.body, {
    status: 200,
    headers: [...value.headers, ["x-wk-cache", state]],
  });
}

async function cached(url: URL, request: Request, env: Env, ctx: ExecutionContext) {
  const key = `cache:${await cacheVersion()}:${url.pathname}${url.search}`;
  const mem = memory.get(key);
  if (mem && Date.now() - mem.at < MEMORY_MS) return toResponse(mem.value, "memory");
  const stored = await bindings.WK_DATA.get<Cached>(key, { type: "json", cacheTtl: 60 });
  if (stored) {
    remember(key, stored);
    return toResponse(stored, "kv");
  }
  const response = await handleAsNodeRequest(PORT, request, env, ctx);
  if (response.status !== 200 || response.headers.has("set-cookie")) return response;
  const body = await response.text();
  const headers = Array.from(response.headers as unknown as Iterable<[string, string]>).filter(
    ([k]) => /^(content-type|cache-control|vary|x-robots-tag)$/i.test(k)
  );
  const value = { body, headers };
  remember(key, value);
  ctx.waitUntil(
    bindings.WK_DATA.put(key, JSON.stringify(value), { expirationTtl: KV_TTL_S }).catch(err =>
      console.error("[cache] KV put failed", err)
    )
  );
  return toResponse(value, "miss");
}

function remember(key: string, value: Cached) {
  if (memory.size >= MEMORY_MAX) memory.delete(memory.keys().next().value!);
  memory.set(key, { at: Date.now(), value });
}

export default {
  async fetch(request: Request, _env: Env, ctx: ExecutionContext) {
    const url = new URL(request.url);
    // www -> apex, same as the Node server's canonical redirect.
    if (url.hostname === "www.wetkittycoastal.com") {
      url.hostname = "wetkittycoastal.com";
      url.protocol = "https:";
      const code = request.method === "GET" || request.method === "HEAD" ? 301 : 308;
      return Response.redirect(url.toString(), code);
    }
    if (url.pathname === "/img" && request.method === "GET")
      return resizedImage(request);
    if (cacheKind(url, request)) return cached(url, request, _env, ctx);
    return handleAsNodeRequest(PORT, request, _env, ctx);
  },
} satisfies ExportedHandler<Env>;

/**
 * Resized WebP product images, same-origin and cached.
 *
 * GET /img?src=<printful file url>&w=<160|400|800|1200>
 *
 * Product photos come from the print partner's CDN as full-size PNGs
 * (~400 KB average, up to 1.3 MB). This route returns a resized WebP and
 * caches it in memory and on disk. The source files are content-addressed,
 * so responses are cached as immutable. If resizing fails for any reason the
 * route redirects to the original file, so a photo is never left blank.
 */
import type { Express, Request, Response } from "express";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const ALLOWED_PREFIX = "https://files.cdn.printful.com/";
export const IMAGE_WIDTHS = [160, 400, 800, 1200] as const;
const CACHE_DIR =
  process.env.IMAGE_CACHE_DIR || path.join(os.tmpdir(), "wk-img-cache");
const MEMORY_LIMIT_BYTES = 64 * 1024 * 1024;
const FETCH_TIMEOUT_MS = 10_000;

const memory = new Map<string, Buffer>();
let memoryBytes = 0;
const inflight = new Map<string, Promise<Buffer | null>>();

type SharpFn = (input: Buffer) => {
  resize: (opts: { width: number; withoutEnlargement: boolean }) => {
    webp: (opts: { quality: number }) => { toBuffer: () => Promise<Buffer> };
  };
};
let sharpLoader: Promise<SharpFn | null> | null = null;

/** sharp is optional: used when installed, otherwise a resize service. */
function loadSharp() {
  if (!sharpLoader) {
    const name = "sharp";
    sharpLoader = import(/* @vite-ignore */ name)
      .then(mod => (mod.default ?? mod) as SharpFn)
      .catch(() => null);
  }
  return sharpLoader;
}

function remember(key: string, data: Buffer) {
  if (data.length > 4 * 1024 * 1024) return;
  memory.set(key, data);
  memoryBytes += data.length;
  while (memoryBytes > MEMORY_LIMIT_BYTES && memory.size) {
    const oldest = memory.keys().next().value as string;
    memoryBytes -= memory.get(oldest)?.length ?? 0;
    memory.delete(oldest);
  }
}

async function fetchWithTimeout(url: string) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "WetKittyCoastal-image/1.0" },
    });
    if (!response.ok) return null;
    return Buffer.from(await response.arrayBuffer());
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function isWebp(data: Buffer | null): data is Buffer {
  return Boolean(
    data &&
      data.length > 12 &&
      data.toString("ascii", 0, 4) === "RIFF" &&
      data.toString("ascii", 8, 12) === "WEBP"
  );
}

async function produce(src: string, width: number): Promise<Buffer | null> {
  const sharp = await loadSharp();
  if (sharp) {
    const original = await fetchWithTimeout(src);
    if (original) {
      try {
        const out = await sharp(original)
          .resize({ width, withoutEnlargement: true })
          .webp({ quality: 80 })
          .toBuffer();
        if (isWebp(out)) return out;
      } catch (err) {
        console.error("[img] sharp failed", err);
      }
    }
  }
  const service = `https://wsrv.nl/?url=${encodeURIComponent(src)}&w=${width}&output=webp&q=80&we`;
  const resized = await fetchWithTimeout(service);
  return isWebp(resized) ? resized : null;
}

async function getResized(src: string, width: number) {
  const key = createHash("sha1").update(`${width}|${src}`).digest("hex");
  const hit = memory.get(key);
  if (hit) return hit;
  const file = path.join(CACHE_DIR, `${key}.webp`);
  try {
    const data = await fs.promises.readFile(file);
    remember(key, data);
    return data;
  } catch {
    // not cached on disk yet
  }
  let job = inflight.get(key);
  if (!job) {
    job = produce(src, width).then(async data => {
      if (data) {
        remember(key, data);
        try {
          await fs.promises.mkdir(CACHE_DIR, { recursive: true });
          await fs.promises.writeFile(file, data);
        } catch {
          // disk cache is best-effort
        }
      }
      return data;
    });
    job.finally(() => inflight.delete(key));
    inflight.set(key, job);
  }
  return job;
}

export function parseImageRequest(query: Request["query"]) {
  const src = typeof query.src === "string" ? query.src : "";
  const width = Number.parseInt(String(query.w ?? ""), 10);
  if (!src.startsWith(ALLOWED_PREFIX) || src.length > 500) return null;
  if (!(IMAGE_WIDTHS as readonly number[]).includes(width)) return null;
  try {
    const url = new URL(src);
    if (url.origin !== "https://files.cdn.printful.com") return null;
  } catch {
    return null;
  }
  return { src, width };
}

export function registerImageRoutes(app: Express) {
  app.get("/img", async (req: Request, res: Response) => {
    const parsed = parseImageRequest(req.query);
    if (!parsed) return res.status(400).type("text/plain").send("Bad image");
    const data = await getResized(parsed.src, parsed.width);
    if (!data) {
      res.set("Cache-Control", "public, max-age=300");
      return res.redirect(302, parsed.src);
    }
    res
      .status(200)
      .set({
        "Content-Type": "image/webp",
        "Cache-Control": "public, max-age=31536000, immutable",
        "Content-Length": String(data.length),
      })
      .end(data);
  });
}

/** Pre-build the card and product-page sizes for lead photos after boot. */
export async function prewarmImages(urls: string[], widths = [400, 800]) {
  const jobs = urls
    .filter(url => url.startsWith(ALLOWED_PREFIX))
    .flatMap(url => widths.map(width => ({ url, width })));
  let next = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const job = jobs[next++];
      await getResized(job.url, job.width).catch(() => null);
    }
  };
  await Promise.all([worker(), worker(), worker()]);
}

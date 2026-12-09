/**
 * Crawlability and link previews: robots.txt, sitemap.xml (with lastmod),
 * Search Console verification, and per-URL <head> tags (title, description,
 * canonical, Open Graph, Twitter, JSON-LD, LCP image preload) rendered into
 * the server HTML so crawlers and link previews see the right page.
 */
import type { Express, Request, Response } from "express";
import { createHash } from "crypto";
import fs from "fs";
import type { Product } from "../../shared/commerce/types";
import {
  CUSTOMER_NAV_SECTIONS,
  LEGACY_COLLECTION_REDIRECTS,
  getShopSection,
} from "../../shared/commerce/sections";
import { catalogWithin, findProduct, listProducts } from "./printful";

const SITE = (
  process.env.PUBLIC_SITE_URL?.trim().replace(/\/$/, "") ||
  "https://wetkittycoastal.com"
);

export const DEFAULT_DESCRIPTION =
  "Ride the Tide. Own the Night. Premium beach and biker lifestyle apparel from Panama City Beach. Beach • Biker • Apparel.";
const DEFAULT_TITLE = "Wet Kitty Coastal | Beach • Biker • Apparel";
const DEFAULT_IMAGE = "/images/lifestyle/sunset-riders.jpg";
const MADE_TO_ORDER = "Ships within 5 business days.";

const STATIC_PAGES: Record<
  string,
  { title: string; description: string; noindex?: boolean }
> = {
  "/about": {
    title: "About Wet Kitty Coastal | Wet Kitty Coastal",
    description: "Stay Salty. Ride Free. Life’s Better Wet. The story of Wet Kitty Coastal, born in Panama City Beach, Florida.",
  },
  "/privacy": {
    title: "Privacy Policy | Wet Kitty Coastal",
    description: "How Wet Kitty Coastal collects, uses and shares information when you shop at wetkittycoastal.com.",
  },
  "/terms": {
    title: "Terms of Service | Wet Kitty Coastal",
    description: "Terms for shopping Wet Kitty Coastal apparel at wetkittycoastal.com.",
  },
  "/faq": {
    title: "FAQ | Wet Kitty Coastal",
    description: "Answers about Wet Kitty Coastal shipping, sizing, care, returns and contact.",
  },
  "/shipping": {
    title: "Shipping | Wet Kitty Coastal",
    description: "Shipping rates and timing for Wet Kitty Coastal gear. Ships within 5 business days.",
  },
  "/contact": {
    title: "Contact | Wet Kitty Coastal",
    description: "Contact Wet Kitty Coastal at bigcat@wetkittycoastal.com.",
  },
  "/returns": {
    title: "Returns | Wet Kitty Coastal",
    description: "Returns and order help for Wet Kitty Coastal gear, including damaged or misprinted items.",
  },
  "/community": {
    title: "Newsletter | Wet Kitty Coastal",
    description: "Get new Wet Kitty Coastal drops by email, and follow along on Instagram and TikTok.",
  },
  "/size-guide": {
    title: "Size Guide | Wet Kitty Coastal",
    description: "Measurements in inches for Wet Kitty Coastal tees, women's tees, raglan baby tees, crop tanks, hoodies, zip hoodies, the letterman jacket and the skater dress.",
  },
  "/affiliates": {
    title: "Affiliate Program | Wet Kitty Coastal",
    description: "Rep Wet Kitty Coastal. Apply to the affiliate program, share your code, and earn commission on every order.",
  },
  "/affiliates/terms": {
    title: "Affiliate Program Terms | Wet Kitty Coastal",
    description: "The rules for the Wet Kitty Coastal affiliate program: how sales are credited, payouts, and what's not allowed.",
  },
  "/affiliates/admin": {
    title: "Affiliate Admin | Wet Kitty Coastal",
    description: DEFAULT_DESCRIPTION,
    noindex: true,
  },
  "/search": {
    title: "Search | Wet Kitty Coastal",
    description: "Search Wet Kitty Coastal tees, hoodies, women's pieces and accessories.",
    noindex: true,
  },
  "/cart": {
    title: "Shopping Cart | Wet Kitty Coastal",
    description: DEFAULT_DESCRIPTION,
    noindex: true,
  },
  "/checkout/success": {
    title: "Order status | Wet Kitty Coastal",
    description: DEFAULT_DESCRIPTION,
    noindex: true,
  },
};

/** Collection hero photos (kept in step with client/src/pages/Collections.tsx). */
const COLLECTION_IMAGES: Record<string, string> = {
  men: "/images/lifestyle/sunset-riders.jpg",
  women: "/images/lifestyle/womens-club.jpg",
  "coastal-ride": "/images/lifestyle/coastal-road.jpg",
  hoodies: "/images/lifestyle/after-dark.jpg",
  accessories: "/images/lifestyle/gulf-wave.jpg",
  apparel: "/images/lifestyle/shop-all.jpg",
};

const SIMPLE_REDIRECTS: Record<string, string> = {
  // Founding Crew is discontinued.
  "/founding-crew": "/collections/apparel",
  "/wishlist": "/",
  "/events": "/",
};

export function siteOrigin() {
  return SITE;
}

export function robotsTxt(): string {
  return [
    "User-agent: *",
    "Allow: /",
    "Disallow: /api/",
    "Disallow: /cart",
    "Disallow: /checkout",
    "Disallow: /search",
    "Disallow: /affiliates/admin",
    "Disallow: /affiliates/stats/",
    "",
    `Sitemap: ${SITE}/sitemap.xml`,
    "",
  ].join("\n");
}

// ---------------------------------------------------------------- sitemap

const BOOT_DAY = new Date().toISOString().slice(0, 10);
const lastmodByUrl = new Map<string, { hash: string; day: string }>();

function lastmodFor(url: string, content: string) {
  const hash = createHash("sha1").update(content).digest("hex");
  const today = new Date().toISOString().slice(0, 10);
  const known = lastmodByUrl.get(url);
  if (!known) {
    lastmodByUrl.set(url, { hash, day: BOOT_DAY });
    return BOOT_DAY;
  }
  if (known.hash !== hash) {
    lastmodByUrl.set(url, { hash, day: today });
    return today;
  }
  return known.day;
}

async function sitemapEntries(): Promise<Array<{ loc: string; lastmod: string }>> {
  const entries = new Map<string, string>();
  const staticPaths = [
    "/",
    "/collections/apparel",
    ...CUSTOMER_NAV_SECTIONS.map(section => `/collections/${section.handle}`),
    "/about",
    "/faq",
    "/shipping",
    "/returns",
    "/size-guide",
    "/contact",
    "/community",
    "/affiliates",
    "/privacy",
    "/terms",
  ];
  for (const path of staticPaths) entries.set(`${SITE}${path}`, BOOT_DAY);
  try {
    const products = await listProducts({ first: 100 });
    for (const product of products) {
      const loc = `${SITE}/products/${product.handle}`;
      const content = JSON.stringify([
        product.title,
        product.description,
        product.images.map(image => image.url),
        product.variants.map(v => [v.id, v.price.amount, v.availableForSale]),
      ]);
      entries.set(loc, lastmodFor(loc, content));
    }
  } catch (err) {
    console.error("[seo] sitemap product list failed:", err);
  }
  return Array.from(entries, ([loc, lastmod]) => ({ loc, lastmod }));
}

export async function sitemapXml(): Promise<string> {
  const entries = await sitemapEntries();
  const body = entries
    .map(
      ({ loc, lastmod }) =>
        `  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>weekly</changefreq>\n  </url>`
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function escapeAttr(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ------------------------------------------------------------- head tags

export type PageHead = {
  status: number;
  redirect?: string;
  title: string;
  description: string;
  canonical: string;
  image: string;
  type: "website" | "product";
  noindex?: boolean;
  jsonLd?: unknown;
  preload?: { href: string; srcset?: string; sizes?: string };
};

function absolute(pathOrUrl: string) {
  return /^https?:\/\//i.test(pathOrUrl) ? pathOrUrl : `${SITE}${pathOrUrl}`;
}

function localWebp(path: string, widths: number[]) {
  return widths
    .map(w => `${path.replace(/\.(jpg|png)$/, `-${w}.webp`)} ${w}w`)
    .join(", ");
}

function productImageSrcset(url: string) {
  return [400, 800, 1200]
    .map(w => `/img?src=${encodeURIComponent(url)}&w=${w} ${w}w`)
    .join(", ");
}

function productDescription(product: Product) {
  const base = (product.description || "").trim();
  // Product copy already states the shipping timing.
  return /business days/i.test(base) ? base : `${base} ${MADE_TO_ORDER}`.trim();
}

function productJsonLd(product: Product, url: string, description: string) {
  const available = product.variants.some(v => v.availableForSale);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description,
    url,
    image: product.images.slice(0, 6).map(image => absolute(image.url)),
    brand: { "@type": "Brand", name: "Wet Kitty Coastal" },
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: product.priceRange.min.currencyCode || "USD",
      lowPrice: product.priceRange.min.amount,
      highPrice: product.priceRange.max.amount,
      offerCount: product.variants.length,
      availability: available
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      seller: { "@type": "Organization", name: "Wet Kitty Coastal" },
    },
  };
}

function notFound(pathname: string): PageHead {
  return {
    status: 404,
    title: "Page not found | Wet Kitty Coastal",
    description: DEFAULT_DESCRIPTION,
    canonical: `${SITE}${pathname}`,
    image: DEFAULT_IMAGE,
    type: "website",
    noindex: true,
  };
}

/** Decide status, redirect and head tags for one request path. */
export async function resolvePageHead(rawPath: string, search = ""): Promise<PageHead> {
  const pathname =
    rawPath.length > 1 ? rawPath.replace(/\/+$/, "") || "/" : rawPath;
  const base = (over: Partial<PageHead>): PageHead => ({
    status: 200,
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    canonical: `${SITE}${pathname === "/" ? "/" : pathname}`,
    image: DEFAULT_IMAGE,
    type: "website",
    ...over,
  });

  if (SIMPLE_REDIRECTS[pathname])
    return base({ status: 301, redirect: SIMPLE_REDIRECTS[pathname] });

  if (pathname === "/") {
    return base({
      preload: {
        href: "/images/lifestyle/hero-sunset-1280.webp",
        srcset: localWebp("/images/lifestyle/hero-sunset.jpg", [640, 1280, 1672]),
        sizes: "100vw",
      },
    });
  }

  if (/^\/affiliates\/stats\/[\w-]{16,100}$/.test(pathname)) {
    return base({ title: "Affiliate Stats | Wet Kitty Coastal", description: DEFAULT_DESCRIPTION, noindex: true });
  }

  if (STATIC_PAGES[pathname]) {
    const page = STATIC_PAGES[pathname];
    return base({ title: page.title, description: page.description, noindex: page.noindex });
  }

  const collection = pathname.match(/^\/collections\/([\w-]+)$/)?.[1];
  if (collection) {
    if (LEGACY_COLLECTION_REDIRECTS[collection])
      return base({ status: 301, redirect: LEGACY_COLLECTION_REDIRECTS[collection] });
    if (collection === "apparel") {
      return base({
        title: "Shop All | Wet Kitty Coastal",
        description:
          "Shop every Wet Kitty tee, hoodie, women's piece, and accessory: premium coastal biker apparel from the Gulf Coast.",
        image: COLLECTION_IMAGES.apparel,
      });
    }
    const section = getShopSection(collection);
    if (!section || !CUSTOMER_NAV_SECTIONS.includes(section)) return notFound(pathname);
    return base({
      title: `${section.subtitle} | ${section.title} | Wet Kitty Coastal`,
      description: `Shop Wet Kitty ${section.subtitle.toLowerCase()}. ${section.description}`,
      image: COLLECTION_IMAGES[section.handle] ?? DEFAULT_IMAGE,
    });
  }

  const handle = pathname.match(/^\/products\/([\w-]+)$/)?.[1];
  if (handle) {
    const catalog = await catalogWithin(3500);
    // Catalog unavailable right now: serve the app and let it load.
    if (!catalog) return base({});
    const product = findProduct(catalog, handle);
    if (!product) return notFound(pathname);
    if (product.handle !== handle)
      return base({ status: 301, redirect: `/products/${product.handle}${search}` });
    const url = `${SITE}/products/${product.handle}`;
    const description = productDescription(product);
    const lead = product.images[0]?.url;
    return base({
      title: `${product.title} | Wet Kitty Coastal`,
      description,
      canonical: url,
      image: lead ?? DEFAULT_IMAGE,
      type: "product",
      jsonLd: productJsonLd(product, url, description),
      preload: lead && /^https:\/\/files\.cdn\.printful\.com\//.test(lead)
        ? {
            href: `/img?src=${encodeURIComponent(lead)}&w=800`,
            srcset: productImageSrcset(lead),
            sizes: "(min-width: 1024px) 50vw, 100vw",
          }
        : undefined,
    });
  }

  return notFound(pathname);
}

function setMeta(html: string, attr: "name" | "property", key: string, content: string) {
  const pattern = new RegExp(
    `<meta\\s+${attr}=["']${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["'][^>]*?>`,
    "is"
  );
  const tag = `<meta ${attr}="${key}" content="${escapeAttr(content)}" />`;
  return pattern.test(html)
    ? html.replace(pattern, tag)
    : html.replace(/<\/head>/i, `    ${tag}\n  </head>`);
}

export function applyPageHead(html: string, head: PageHead): string {
  let out = html;
  const image = absolute(head.image);
  out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeAttr(head.title)}</title>`);
  out = setMeta(out, "name", "description", head.description);
  out = out.replace(
    /<link\s+rel=["']canonical["'][^>]*>/i,
    `<link rel="canonical" href="${escapeAttr(head.canonical)}" />`
  );
  out = setMeta(out, "property", "og:type", head.type);
  out = setMeta(out, "property", "og:url", head.canonical);
  out = setMeta(out, "property", "og:title", head.title);
  out = setMeta(out, "property", "og:description", head.description);
  out = setMeta(out, "property", "og:image", image);
  out = setMeta(out, "name", "twitter:title", head.title);
  out = setMeta(out, "name", "twitter:description", head.description);
  out = setMeta(out, "name", "twitter:image", image);
  const extra: string[] = [];
  if (head.noindex) extra.push(`<meta name="robots" content="noindex" />`);
  if (head.preload) {
    extra.push(
      `<link rel="preload" as="image" fetchpriority="high" href="${escapeAttr(head.preload.href)}"${
        head.preload.srcset ? ` imagesrcset="${escapeAttr(head.preload.srcset)}"` : ""
      }${head.preload.sizes ? ` imagesizes="${escapeAttr(head.preload.sizes)}"` : ""} />`
    );
  }
  if (head.jsonLd) {
    extra.push(
      `<script type="application/ld+json">${JSON.stringify(head.jsonLd).replace(/</g, "\\u003c")}</script>`
    );
  }
  if (extra.length)
    out = out.replace(/<\/head>/i, `    ${extra.join("\n    ")}\n  </head>`);
  return out;
}

/**
 * Inject Google Search Console verification meta when GOOGLE_SITE_VERIFICATION
 * is set. Also fills empty content="" placeholders left in index.html.
 */
export function injectHtmlSeo(html: string): string {
  // Previews/staging: keep test traffic out of GA4 (DISABLE_ANALYTICS=true).
  if (process.env.DISABLE_ANALYTICS === "true") {
    html = html.replace(
      /\s*<!-- Google tag \(gtag\.js\) -->[\s\S]*?<\/script>\s*<script>[\s\S]*?gtag\('config'[^<]*<\/script>/i,
      "\n    <meta name=\"robots\" content=\"noindex\" />"
    );
  }
  const token = process.env.GOOGLE_SITE_VERIFICATION?.trim();
  if (!token) return html;

  if (/name=["']google-site-verification["']/i.test(html)) {
    return html.replace(
      /(<meta\s+name=["']google-site-verification["']\s+content=["'])[^"']*(["']\s*\/?>)/i,
      `$1${token}$2`
    );
  }

  const tag = `<meta name="google-site-verification" content="${token}" />`;
  if (/<\/head>/i.test(html)) {
    return html.replace(/<\/head>/i, `    ${tag}\n  </head>`);
  }
  return `${tag}\n${html}`;
}

/** Express routes that must beat the SPA fallback. */
export function registerSeoRoutes(app: Express) {
  app.get("/robots.txt", (_req, res) => {
    res
      .status(200)
      .type("text/plain; charset=utf-8")
      .set("Cache-Control", "public, max-age=3600")
      .send(robotsTxt());
  });

  app.get("/sitemap.xml", async (_req, res) => {
    try {
      const xml = await sitemapXml();
      res
        .status(200)
        .type("application/xml; charset=utf-8")
        .set("Cache-Control", "public, max-age=600")
        .send(xml);
    } catch (err) {
      console.error("[seo] sitemap error:", err);
      res.status(500).type("text/plain").send("Sitemap unavailable");
    }
  });
}

let templateCache: { path: string; html: string } | null = null;
let templateLoader: (() => Promise<string>) | null = null;

/** Cloudflare Workers: read index.html from the static assets binding. */
export function setTemplateLoader(loader: (() => Promise<string>) | null) {
  templateLoader = loader;
  templateCache = null;
}

async function readTemplate(filePath: string) {
  if (templateCache?.path === filePath) return templateCache.html;
  const html = templateLoader
    ? await templateLoader()
    : await fs.promises.readFile(filePath, "utf-8");
  templateCache = { path: filePath, html };
  return html;
}

/** Render index.html for this URL with the right status, redirect and head tags. */
export async function sendAppHtml(req: Request, res: Response, filePath: string) {
  const [pathname, ...rest] = req.originalUrl.split("?");
  const search = rest.length ? `?${rest.join("?")}` : "";
  let head: PageHead;
  try {
    head = await resolvePageHead(decodeURI(pathname), search);
  } catch (err) {
    console.error("[seo] head resolve failed", err);
    head = {
      status: 200,
      title: DEFAULT_TITLE,
      description: DEFAULT_DESCRIPTION,
      canonical: `${SITE}/`,
      image: DEFAULT_IMAGE,
      type: "website",
    };
  }
  if (head.redirect) {
    const target = head.redirect.includes("?") || !search || head.redirect.endsWith(search)
      ? head.redirect
      : `${head.redirect}${search}`;
    return res.redirect(head.status === 302 ? 302 : 301, target);
  }
  try {
    const template = await readTemplate(filePath);
    res
      .status(head.status)
      .type("text/html; charset=utf-8")
      .set("Cache-Control", "no-cache")
      .send(applyPageHead(injectHtmlSeo(template), head));
  } catch {
    res.status(500).type("text/plain").send("index.html missing");
  }
}

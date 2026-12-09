import "dotenv/config";
import "./liveDefaults";
import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { registerStorageProxy } from "./storageProxy";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { registerStripeWebhook } from "./stripe";
import { registerSeoRoutes } from "./seo";
import { prewarmImages, registerImageRoutes } from "./images";
import { warmCatalog } from "./printful";
import { referralMiddleware } from "../affiliates/service";

const CANONICAL_HOST = "wetkittycoastal.com";

/**
 * www -> apex and http -> https, at the app level (Hostinger's edge may also
 * do this). Only acts on our own hostnames, so previews and health checks are
 * untouched. The https redirect only trusts an explicit "http" from the proxy
 * and can be switched off with FORCE_HTTPS_REDIRECT=false.
 */
function canonicalHostRedirect(): express.RequestHandler {
  return (req, res, next) => {
    if (process.env.NODE_ENV !== "production") return next();
    if (req.path.startsWith("/api/webhooks/")) return next();
    const host = String(req.headers["x-forwarded-host"] || req.headers.host || "")
      .split(",")[0]
      .trim()
      .toLowerCase()
      .replace(/:\d+$/, "");
    const proto = String(req.headers["x-forwarded-proto"] || "")
      .split(",")[0]
      .trim()
      .toLowerCase();
    const isOurs = host === CANONICAL_HOST || host === `www.${CANONICAL_HOST}`;
    if (!isOurs) return next();
    const toApex = host === `www.${CANONICAL_HOST}`;
    const toHttps =
      HTTPS_REDIRECT_ENABLED &&
      proto === "http" &&
      process.env.FORCE_HTTPS_REDIRECT !== "false";
    if (!toApex && !toHttps) return next();
    const code = req.method === "GET" || req.method === "HEAD" ? 301 : 308;
    return res.redirect(code, `https://${CANONICAL_HOST}${req.originalUrl}`);
  };
}

// The Hostinger edge sends x-forwarded-proto=https for https requests (verified
// live), so redirecting only when it says "http" cannot loop.
const HTTPS_REDIRECT_ENABLED = true;

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  const app = express();
  const server = createServer(app);
  app.set("trust proxy", true);
  app.disable("x-powered-by");
  app.use(canonicalHostRedirect());
  // Stripe must receive the exact raw request body so its signature can be verified.
  registerStripeWebhook(app);
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  registerStorageProxy(app);
  // ?ref=CODE affiliate links: set the referral cookie and count the click.
  app.use(referralMiddleware());
  registerImageRoutes(app);
  registerOAuthRoutes(app);
  // robots.txt + sitemap.xml (must beat SPA fallback)
  registerSeoRoutes(app);
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
    void warmCatalog().then(products => {
      if (!products) return;
      // First two photos of each product: card lead + gallery second shot.
      const urls = products.flatMap(product =>
        product.images.slice(0, 2).map(image => image.url)
      );
      return prewarmImages(urls);
    });
  });
}

startServer().catch(console.error);

/**
 * The same Express app as server/_core/index.ts, minus Vite, the port search
 * and the boot-time warmups, for Cloudflare Workers (see ./index.ts).
 */
import express from "express";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "../_core/oauth";
import { registerStorageProxy } from "../_core/storageProxy";
import { appRouter } from "../routers";
import { createContext } from "../_core/context";
import { registerStripeWebhook } from "../_core/stripe";
import { registerSeoRoutes, sendAppHtml } from "../_core/seo";
import { registerImageRoutes } from "../_core/images";
import { referralMiddleware } from "../affiliates/service";

export function createWorkerApp() {
  const app = express();
  app.set("trust proxy", true);
  app.disable("x-powered-by");
  if (process.env.NOINDEX === "true") {
    app.use((_req, res, next) => {
      res.setHeader("X-Robots-Tag", "noindex, nofollow");
      next();
    });
  }
  registerStripeWebhook(app);
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ limit: "1mb", extended: true }));
  registerStorageProxy(app);
  app.use(referralMiddleware());
  // /img is answered in the Worker before Express; this is a fallback only.
  registerImageRoutes(app);
  registerOAuthRoutes(app);
  registerSeoRoutes(app);
  app.use(
    "/api/trpc",
    createExpressMiddleware({ router: appRouter, createContext })
  );
  // Static files are served by Workers static assets before this runs;
  // everything else is the app shell with per-page head tags.
  app.use("*", (req, res) => {
    void sendAppHtml(req, res, "index.html");
  });
  return app;
}

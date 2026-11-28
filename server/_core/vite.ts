import express, { type Express } from "express";
import fs from "fs";
import { type Server } from "http";
import { nanoid } from "nanoid";
import path from "path";
import { createServer as createViteServer } from "vite";
import viteConfig from "../../vite.config";
import { applyPageHead, injectHtmlSeo, resolvePageHead, sendAppHtml } from "./seo";

export async function setupVite(app: Express, server: Server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true as const,
  };

  const vite = await createViteServer({
    ...viteConfig,
    configFile: false,
    server: serverOptions,
    appType: "custom",
  });

  app.use(vite.middlewares);
  app.use("*", async (req, res, next) => {
    const url = req.originalUrl;

    try {
      const clientTemplate = path.resolve(
        import.meta.dirname,
        "../..",
        "client",
        "index.html"
      );

      // always reload the index.html file from disk incase it changes
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      const [pathname, ...rest] = url.split("?");
      const head = await resolvePageHead(pathname, rest.length ? `?${rest.join("?")}` : "");
      if (head.redirect) return res.redirect(301, head.redirect);
      const page = await vite.transformIndexHtml(url, applyPageHead(injectHtmlSeo(template), head));
      res.status(head.status).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  });
}

export function serveStatic(app: Express) {
  const distPath =
    process.env.NODE_ENV === "development"
      ? path.resolve(import.meta.dirname, "../..", "dist", "public")
      : path.resolve(import.meta.dirname, "public");
  if (!fs.existsSync(distPath)) {
    console.error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }

  // Hashed build assets never change; cache them for a year.
  app.use(
    "/assets",
    express.static(path.join(distPath, "assets"), {
      index: false,
      immutable: true,
      maxAge: "365d",
    })
  );
  // Do not auto-serve index.html for "/": the HTML gets per-page head tags.
  app.use(
    express.static(distPath, {
      index: false,
      setHeaders(res, filePath) {
        if (/\.(webp|jpg|png|svg|ico|woff2?)$/i.test(filePath))
          res.setHeader("Cache-Control", "public, max-age=604800");
      },
    })
  );

  // Everything else gets the app with the right status (404 for unknown
  // pages/products), redirects (old handles, retired pages) and head tags.
  app.use("*", (req, res) => {
    void sendAppHtml(req, res, path.resolve(distPath, "index.html"));
  });
}

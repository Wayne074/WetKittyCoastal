// Cloudflare Workers build, step 1 of 2 (wrangler bundles npm packages next).
// Bundles our server code from server/worker/index.ts, swapping server/db.ts
// for server/worker/db.ts so MySQL/drizzle never reach the Worker.
import { build } from "esbuild";
import path from "node:path";
import { writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const realDb = path.join(root, "server", "db.ts");
const workerDb = path.join(root, "server", "worker", "db.ts");

const swapDb = {
  name: "swap-db",
  setup(b) {
    b.onResolve({ filter: /(^|\/)db$/ }, args => {
      if (!args.importer) return;
      const target = path.resolve(path.dirname(args.importer), args.path) + ".ts";
      if (target === realDb) return { path: workerDb };
    });
  },
};

await build({
  entryPoints: [path.join(root, "server", "worker", "index.ts")],
  outfile: path.join(root, "dist", "worker", "index.js"),
  bundle: true,
  format: "esm",
  platform: "node",
  target: "es2022",
  packages: "external",
  external: ["cloudflare:*"],
  plugins: [swapDb],
  logLevel: "warning",
  metafile: false,
});
// iconv-lite's "browser" field blanks out lib/streams, which crashes
// body-parser under wrangler's bundler; ship a Node-targeted copy instead
// (wrangler.jsonc aliases "iconv-lite" to it).
const fromExpress = createRequire(realpathSync(path.join(root, "node_modules", "express", "package.json")));
const fromBodyParser = createRequire(fromExpress.resolve("body-parser"));
const rawBody = createRequire(fromBodyParser.resolve("raw-body"));
await build({
  entryPoints: [rawBody.resolve("iconv-lite")],
  outfile: path.join(root, "dist", "worker", "iconv-lite.cjs"),
  bundle: true,
  format: "cjs",
  platform: "node",
  target: "es2022",
  logLevel: "warning",
});

// Long cache for hashed Vite assets (Workers static assets reads _headers).
await writeFile(
  path.join(root, "dist", "public", "_headers"),
  "/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n"
);
console.log("worker bundle: dist/worker/index.js");

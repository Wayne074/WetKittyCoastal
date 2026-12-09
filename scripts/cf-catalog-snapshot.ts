/**
 * Cloudflare Workers catalog snapshot.
 *
 * The Worker cannot crawl Printful itself (free plan: 50 outbound requests
 * per visit), so this crawls it once from Node and uploads the normalised
 * catalog to KV key catalog:v1, which the Worker reads.
 *
 *   PRINTFUL_API_TOKEN=... COMFORT_COLORS_CATALOG=true \
 *     npx tsx scripts/cf-catalog-snapshot.ts [--upload]
 *
 * Read-only on Printful. --upload runs `wrangler kv key put --remote`.
 */
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { crawlPrintfulCatalog } from "../server/_core/printful";

const out = process.env.SNAPSHOT_FILE || "/tmp/wk-catalog-snapshot.json";
const products = await crawlPrintfulCatalog();
const snapshot = { updatedAt: new Date().toISOString(), products };
writeFileSync(out, JSON.stringify(snapshot));
console.log(`catalog: ${products.length} products -> ${out}`);
if (process.argv.includes("--upload")) {
  execFileSync(
    process.env.WRANGLER || "npx",
    [
      ...(process.env.WRANGLER ? [] : ["wrangler"]),
      "kv", "key", "put", "catalog:v1",
      "--binding", "WK_DATA", "--remote", "--path", out,
    ],
    { stdio: "inherit" }
  );
  // New version -> the Worker's page/API cache starts fresh.
  execFileSync(
    process.env.WRANGLER || "npx",
    [
      ...(process.env.WRANGLER ? [] : ["wrangler"]),
      "kv", "key", "put", "catalog:version", snapshot.updatedAt,
      "--binding", "WK_DATA", "--remote",
    ],
    { stdio: "inherit" }
  );
}

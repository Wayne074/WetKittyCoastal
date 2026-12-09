#!/usr/bin/env node
/**
 * Heavyweight tee swap: moves each tee sync variant to its Comfort Colors
 * catalog variant per docs/comfort-colors/swap-plan.json.
 *
 *   node scripts/printful-tee-swap.mjs            # dry run (default): prints only
 *   node scripts/printful-tee-swap.mjs --execute  # applies the plan
 *   --only=<sync_product_id>                      # limit to one product (try one first)
 *
 * Never changes retail prices, never deletes anything, and skips held
 * variants (colors with no match) and the babydolls/crop tank.
 * Needs PRINTFUL_API_TOKEN (and PRINTFUL_STORE_ID if the token covers more
 * than one store). Run only after Wayne's OK.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const plan = JSON.parse(
  fs.readFileSync(path.join(here, "..", "docs", "comfort-colors", "swap-plan.json"), "utf8")
);
const execute = process.argv.includes("--execute");
const only = process.argv.find(a => a.startsWith("--only="))?.split("=")[1];
const skip = new Set((process.argv.find(a => a.startsWith("--skip="))?.split("=")[1] ?? "").split(",").filter(Boolean));
const token = process.env.PRINTFUL_API_TOKEN?.trim();
if (execute && !token) {
  console.error("PRINTFUL_API_TOKEN is not set.");
  process.exit(1);
}
const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
if (process.env.PRINTFUL_STORE_ID) headers["X-PF-Store-Id"] = process.env.PRINTFUL_STORE_ID.trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = [];

for (const product of plan.products) {
  if (only && String(product.sync_product_id) !== only) continue;
  if (skip.has(String(product.sync_product_id))) continue;
  console.log(`\n${product.name} (${product.sync_product_id}) -> ${product.to_catalog.model}, ${product.placement} file ${product.file_id}`);
  for (const v of product.variants) {
    const body = {
      variant_id: v.to.variant_id,
      retail_price: v.retail_price,
      files: [{ type: product.printful_file_type, id: product.file_id }],
    };
    const line = `  ${v.sync_variant_id}: ${v.from.color}/${v.from.size} -> ${v.to.color}/${v.to.size} (cost $${v.to.cost}), retail $${v.retail_price}`;
    if (!execute) {
      console.log(line);
      continue;
    }
    for (let attempt = 0; attempt < 5; attempt++) {
      let res;
      try {
        res = await fetch(`https://api.printful.com/store/variants/${v.sync_variant_id}`, {
          method: "PUT",
          headers,
          body: JSON.stringify(body),
        });
      } catch (err) {
        console.log(`${line} network error, retrying`);
        await sleep(10000);
        continue;
      }
      if (res.status === 429) {
        await sleep((Number(res.headers.get("retry-after")) || 30) * 1000);
        continue;
      }
      const json = await res.json().catch(() => ({}));
      const ok = res.ok;
      console.log(`${line} ${ok ? "OK" : `FAILED ${res.status} ${json?.error?.message ?? ""}`}`);
      log.push({ sync_variant_id: v.sync_variant_id, ok, status: res.status });
      if (!ok && attempt === 0 && res.status >= 400 && res.status < 500) {
        console.error("Stopping: Printful rejected the change. See the plan's fallback method.");
        process.exit(2);
      }
      break;
    }
    await sleep(600);
  }
  for (const h of (product.dropped_duplicates || [])) console.log(`  DROP ${h.sync_variant_id}: ${h.from.color}/${h.from.size} (${h.reason})`);
  for (const h of product.held_variants) console.log(`  HOLD ${h.sync_variant_id}: ${h.from.color}/${h.from.size} (${h.reason})`);
}
if (execute) fs.writeFileSync(path.join(here, `tee-swap-log-${Date.now()}.json`), JSON.stringify(log, null, 1));
console.log(execute ? "\nDone." : "\nDry run only. Nothing was changed. Add --execute to apply.");

# Cloudflare Workers deploy

LIVE (Dec 9, 2026) at https://wetkittycoastal.wetkittycoastal.workers.dev: live Stripe
(acct_1UGLgZEe3jlHjcBc), fulfillment on, noindex + analytics off until the DNS move.
Stripe endpoint we_1Uks9pEe3jlHjcBcKYcOgRsY (workers.dev) exists but is DISABLED on purpose:
after the DNS move the existing wetkittycoastal.com endpoint reaches the Worker, and two
enabled endpoints would process every order twice. STRIPE_WEBHOOK_SECRET holds both secrets. Account "Bigcat@wetkittycoastal.com's Account", KV namespace
`wetkittycoastal-data` (binding WK_DATA).

## Build + deploy
    pnpm build                       # or: npx vite build  (client -> dist/public)
    node scripts/build-worker.mjs    # server -> dist/worker
    npx wrangler deploy
Secrets (never committed): `npx wrangler secret bulk <file.json>` with STRIPE_SECRET_KEY,
STRIPE_WEBHOOK_SECRET, CART_SIGNING_SECRET, AFFILIATE_ADMIN_PASSWORD, PRINTFUL_API_TOKEN.

## How it differs from the Node server
- Express runs through Workers Node HTTP compat (server/worker/index.ts, app.ts).
- Static files: Workers static assets (dist/public). /robots.txt, /sitemap.xml stay dynamic.
- Data: KV keys `doc:affiliates.json`, `doc:email-subscribers.json` (same JSON as DATA_DIR).
  KV is last-writer-wins and can take up to ~60 s to show a change in other locations.
- Catalog: KV `catalog:v1` snapshot, written by scripts/cf-catalog-snapshot.ts --upload
  (the free plan's 50 outbound requests per visit is less than a Printful crawl).
  Re-run it after any Printful product change.
- /img redirects to wsrv.nl (wsrv refuses requests from Workers; no sharp on Workers).
- Public pages and catalog API answers are cached in memory + KV per deploy/snapshot
  (keeps most requests under the free plan's 10 ms CPU).
- server/db.ts is replaced by server/worker/db.ts in the bundle (no MySQL/drizzle).

## Going to production (all need Wayne's OK)
1. Secrets: live STRIPE_SECRET_KEY (sk_live_/rk_live_), live webhook secret, a new admin
   password; vars: NODE_ENV=production, PUBLIC_SITE_URL=https://wetkittycoastal.com, remove
   NOINDEX/DISABLE_ANALYTICS/ORDER_FULFILLMENT_DISABLED (and COMFORT_COLORS_CATALOG stays true).
2. Stripe webhook endpoint https://wetkittycoastal.com/api/webhooks/stripe (same events as
   the Hostinger one), put its signing secret in STRIPE_WEBHOOK_SECRET.
3. Data: copy Hostinger DATA_DIR affiliates.json + email-subscribers.json into KV
   (`wrangler kv key put doc:affiliates.json --path ... --binding WK_DATA --remote`) right
   before the cutover, with the Hostinger admin frozen.
4. DNS: add wetkittycoastal.com to Cloudflare, copy EVERY record from Hostinger first (MX,
   SPF/DKIM/DMARC TXT, autodiscover/mail CNAMEs, verification TXT), then switch nameservers
   at the registrar, then add the Worker custom domain for wetkittycoastal.com + www.

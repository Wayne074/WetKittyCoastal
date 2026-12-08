# Affiliate program

Built into the site. No paid apps.

## Pages
- `/affiliates`: public apply form (name, email, PayPal email, socials, short note). Linked in the footer and in the sitemap.
- `/affiliates/admin`: Wayne's admin. Password from `AFFILIATE_ADMIN_PASSWORD`. Approve or reject applicants, set commission % and discount % (default 10% each), see clicks, orders, sales, commission, paid and owed per affiliate, and mark PayPal payouts paid.
- `/affiliates/stats/<secret>`: each affiliate's private stats page (clicks, orders, sales, commission, paid, owed). The link is shown in the admin; send it to the affiliate with their code. `noindex`, and disallowed in robots.txt.

## How it works
1. Approve an applicant. The site makes a referral code (or uses the one you type, e.g. `JAKE10`) and, with Stripe on, a Stripe **promotion code** with that text, backed by one reusable coupon per discount % (`wk-affiliate-10pct`, 10% off, once).
2. Referral link: `https://wetkittycoastal.com/?ref=JAKE10` (any page works). The server sets a `wk_ref` cookie (30 days by default, setting in admin) and counts one click per browser.
3. Checkout: with the cookie, the Stripe session gets `metadata.affiliate_code` and the affiliate's promotion code is applied automatically. Without the cookie, customers can still type the code in Stripe's promo box.
4. Attribution happens when the order is paid, from the existing Stripe flow: the `/checkout/success` page and the `checkout.session.completed` webhook. Each Stripe session counts once. A typed promo code wins over the cookie.
5. Commission = commission % x (subtotal - discount). Shipping and tax are not included. Each affiliate keeps the rates they were approved with; changing the settings affects new approvals.
6. Payouts are manual: pay by PayPal, then click "Mark paid" with the amount and PayPal transaction id.

## Storage
`DATA_DIR/affiliates.json` (default `../wkc-data/` next to the app folder), the same file-store approach as the newsletter fallback, because Hostinger has no MySQL `DATABASE_URL`. It lives outside the app folder so redeploys don't wipe it. Writes are queued and atomic. Back it up with the newsletter file.

## Stripe safety
- Test key (`sk_test_`): real test-mode codes.
- Live key: codes are only created when `AFFILIATE_LIVE_PROMO_CODES=true`. Until then approvals are dry runs (code saved locally; referral links still attribute orders, but the typed code won't work at Stripe checkout).
- Rejecting or deactivating an affiliate deactivates their Stripe promotion code.

## Env vars for go-live (Hostinger)
- `AFFILIATE_ADMIN_PASSWORD` (required, 8+ characters)
- `AFFILIATE_LIVE_PROMO_CODES=true` (when you want real live promo codes)
- `DATA_DIR` (optional; only if the default `../wkc-data` isn't writable)
- Existing: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `PUBLIC_SITE_URL=https://wetkittycoastal.com`

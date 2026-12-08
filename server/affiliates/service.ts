/**
 * Affiliate program logic: apply, approve (with a Stripe promotion code),
 * referral clicks, order attribution, commissions and manual PayPal payouts.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import type { Request, Response, NextFunction } from "express";
import { parse as parseCookie } from "cookie";
import {
  type Affiliate,
  type AffiliateData,
  type AffiliateSettings,
  type PromoMode,
  newAffiliateId,
  newPayoutId,
  newStatsToken,
  readAffiliateData,
  updateAffiliateData,
} from "./store";

export const REF_COOKIE = "wk_ref";
const ADMIN_COOKIE = "wk_aff_admin";
const ADMIN_SESSION_MS = 12 * 60 * 60 * 1000;
const STRIPE_API = "https://api.stripe.com/v1";

/* ------------------------------------------------------------------ */
/* Admin password (env AFFILIATE_ADMIN_PASSWORD)                        */
/* ------------------------------------------------------------------ */

function adminPassword() {
  return process.env.AFFILIATE_ADMIN_PASSWORD?.trim() ?? "";
}

export function isAdminConfigured() {
  return adminPassword().length >= 8;
}

function sign(value: string) {
  // Keyed on the password itself, so changing the password logs everyone out.
  return createHmac("sha256", `wk-aff-admin:${adminPassword()}`)
    .update(value)
    .digest("base64url");
}

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function checkAdminPassword(candidate: string) {
  if (!isAdminConfigured()) return false;
  return safeEqual(sign(candidate), sign(adminPassword()));
}

export function issueAdminCookie(req: Request, res: Response) {
  const expires = Date.now() + ADMIN_SESSION_MS;
  const value = `${expires}.${sign(String(expires))}`;
  res.cookie(ADMIN_COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: req.secure || req.headers["x-forwarded-proto"] === "https",
    path: "/",
    maxAge: ADMIN_SESSION_MS,
  });
}

export function clearAdminCookie(res: Response) {
  res.clearCookie(ADMIN_COOKIE, { path: "/" });
}

export function isAdminRequest(req: Request) {
  if (!isAdminConfigured()) return false;
  const raw = cookies(req)[ADMIN_COOKIE];
  if (!raw) return false;
  const [expires, mac] = raw.split(".");
  if (!expires || !mac || Number(expires) < Date.now()) return false;
  return safeEqual(mac, sign(expires));
}

function cookies(req: Request): Record<string, string | undefined> {
  return parseCookie(req.headers.cookie ?? "");
}

/* ------------------------------------------------------------------ */
/* Helpers                                                              */
/* ------------------------------------------------------------------ */

export function normalizeCode(code: string) {
  return code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function suggestCode(name: string, taken: Set<string>) {
  const base =
    name
      .normalize("NFKD")
      .replace(/[^A-Za-z]/g, "")
      .toUpperCase()
      .slice(0, 8) || "WETKITTY";
  for (let i = 0; i < 1000; i++) {
    const candidate = `${base}${Math.floor(10 + Math.random() * 90)}`;
    if (!taken.has(candidate)) return candidate;
  }
  return `${base}${Date.now() % 100000}`;
}

function clampPct(value: number) {
  if (!Number.isFinite(value)) return 10;
  return Math.min(90, Math.max(0, Math.round(value * 100) / 100));
}

export function publicSiteUrl() {
  return (process.env.PUBLIC_SITE_URL?.trim() || "https://wetkittycoastal.com").replace(/\/+$/, "");
}

/* ------------------------------------------------------------------ */
/* Stripe promotion codes                                               */
/* ------------------------------------------------------------------ */

function stripeKey() {
  return process.env.STRIPE_SECRET_KEY?.trim() ?? "";
}

/**
 * Which way promo codes get made:
 * - test key (sk_test_/rk_test_): real Stripe test-mode codes;
 * - live key: only when AFFILIATE_LIVE_PROMO_CODES=true, otherwise dry-run;
 * - no key: dry-run (code is saved here, nothing is created in Stripe).
 */
export function promoMode(): PromoMode {
  const key = stripeKey();
  if (!key) return "dry-run";
  if (/^(sk|rk)_test_/.test(key)) return "stripe-test";
  if (process.env.AFFILIATE_LIVE_PROMO_CODES === "true") return "stripe-live";
  return "dry-run";
}

async function stripePost<T>(path: string, params: URLSearchParams) {
  const response = await fetch(`${STRIPE_API}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${stripeKey()}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params,
  });
  const json = (await response.json().catch(() => null)) as
    | (T & { error?: { message?: string; code?: string } })
    | null;
  return { ok: response.ok, status: response.status, json };
}

async function stripeGet<T>(path: string) {
  const response = await fetch(`${STRIPE_API}${path}`, {
    headers: { Authorization: `Bearer ${stripeKey()}` },
  });
  const json = (await response.json().catch(() => null)) as T | null;
  return { ok: response.ok, status: response.status, json };
}

/** One reusable coupon per discount %, e.g. wk-affiliate-10pct. */
async function ensureCoupon(discountPct: number) {
  const id = `wk-affiliate-${String(discountPct).replace(".", "_")}pct`;
  const existing = await stripeGet<{ id: string }>(`/coupons/${id}`);
  if (existing.ok && existing.json?.id) return id;
  const params = new URLSearchParams();
  params.set("id", id);
  params.set("percent_off", String(discountPct));
  params.set("duration", "once");
  params.set("name", `Wet Kitty affiliate ${discountPct}% off`);
  params.set("metadata[program]", "wet-kitty-affiliate");
  const created = await stripePost<{ id: string }>("/coupons", params);
  if (!created.ok || !created.json?.id) {
    throw new Error(
      `Stripe coupon failed: ${created.json?.error?.message ?? created.status}`
    );
  }
  return created.json.id;
}

async function createPromotionCode(input: {
  code: string;
  couponId: string;
  affiliateId: string;
}) {
  const base = () => {
    const params = new URLSearchParams();
    params.set("code", input.code);
    params.set("metadata[program]", "wet-kitty-affiliate");
    params.set("metadata[affiliate_id]", input.affiliateId);
    return params;
  };
  // Older API versions take `coupon`; 2025+ versions take `promotion[...]`.
  const legacy = base();
  legacy.set("coupon", input.couponId);
  let result = await stripePost<{ id: string }>("/promotion_codes", legacy);
  if (!result.ok && /coupon|promotion/i.test(result.json?.error?.message ?? "")) {
    const modern = base();
    modern.set("promotion[type]", "coupon");
    modern.set("promotion[coupon]", input.couponId);
    result = await stripePost<{ id: string }>("/promotion_codes", modern);
  }
  if (!result.ok || !result.json?.id) {
    throw new Error(
      `Stripe promotion code failed: ${result.json?.error?.message ?? result.status}`
    );
  }
  return result.json.id;
}

async function deactivatePromotionCode(id: string) {
  const params = new URLSearchParams();
  params.set("active", "false");
  await stripePost(`/promotion_codes/${encodeURIComponent(id)}`, params);
}

/* ------------------------------------------------------------------ */
/* Public: apply, referral clicks, stats                                */
/* ------------------------------------------------------------------ */

export async function applyAsAffiliate(input: {
  name: string;
  email: string;
  paypalEmail: string;
  socials: string;
  note: string;
}) {
  const email = input.email.trim().toLowerCase();
  return updateAffiliateData(data => {
    const existing = data.affiliates.find(a => a.email === email);
    if (existing && existing.status !== "rejected") {
      return { ok: true as const, duplicate: true };
    }
    const affiliate: Affiliate = {
      id: newAffiliateId(),
      name: input.name.trim(),
      email,
      paypalEmail: input.paypalEmail.trim().toLowerCase(),
      socials: input.socials.trim(),
      note: input.note.trim(),
      status: "pending",
      createdAt: new Date().toISOString(),
      statsToken: newStatsToken(),
      clicks: 0,
    };
    data.affiliates.push(affiliate);
    return { ok: true as const, duplicate: false };
  });
}

/**
 * Express middleware: `?ref=CODE` on any page sets the referral cookie for
 * an approved affiliate and counts one click per browser.
 */
export function referralMiddleware() {
  return async (req: Request, res: Response, next: NextFunction) => {
    const ref = typeof req.query.ref === "string" ? normalizeCode(req.query.ref) : "";
    if (!ref || req.method !== "GET" || req.path.startsWith("/api/")) return next();
    try {
      const data = await readAffiliateData();
      const affiliate = data.affiliates.find(
        a => a.status === "approved" && a.code === ref
      );
      if (affiliate) {
        const current = cookies(req)[REF_COOKIE];
        res.cookie(REF_COOKIE, ref, {
          httpOnly: false,
          sameSite: "lax",
          secure: req.secure || req.headers["x-forwarded-proto"] === "https",
          path: "/",
          maxAge: data.settings.cookieDays * 24 * 60 * 60 * 1000,
        });
        if (current !== ref) {
          await updateAffiliateData(d => {
            const a = d.affiliates.find(x => x.id === affiliate.id);
            if (a) a.clicks += 1;
          });
        }
      }
    } catch (error) {
      console.error("[Affiliates] referral tracking failed", error);
    }
    next();
  };
}

/** Approved affiliate from the referral cookie, if any. */
export async function referralFromRequest(req: Request) {
  const ref = normalizeCode(cookies(req)[REF_COOKIE] ?? "");
  if (!ref) return null;
  const data = await readAffiliateData();
  return data.affiliates.find(a => a.status === "approved" && a.code === ref) ?? null;
}

/** Public info for the referral banner/cart (no private fields). */
export async function referralInfo(req: Request) {
  const affiliate = await referralFromRequest(req);
  if (!affiliate) return null;
  return {
    code: affiliate.code!,
    discountPct: affiliate.discountPct ?? 0,
    applied: Boolean(affiliate.stripePromotionCodeId),
  };
}

function money(cents: number) {
  return Math.round(cents) / 100;
}

function totalsFor(data: AffiliateData, affiliateId: string) {
  const orders = data.orders.filter(o => o.affiliateId === affiliateId);
  const payouts = data.payouts.filter(p => p.affiliateId === affiliateId);
  const sales = orders.reduce((sum, o) => sum + o.commissionBase, 0);
  const commission = orders.reduce((sum, o) => sum + o.commission, 0);
  const paid = payouts.reduce((sum, p) => sum + p.amount, 0);
  return {
    orders: orders.length,
    sales: money(sales),
    commission: money(commission),
    paid: money(paid),
    owed: money(commission - paid),
  };
}

export async function affiliateStats(token: string) {
  const data = await readAffiliateData();
  const affiliate = data.affiliates.find(
    a => a.statsToken.length > 10 && safeEqual(a.statsToken, token)
  );
  if (!affiliate) return null;
  const totals = totalsFor(data, affiliate.id);
  return {
    name: affiliate.name,
    status: affiliate.status,
    code: affiliate.code ?? null,
    referralLink: affiliate.code ? `${publicSiteUrl()}/?ref=${affiliate.code}` : null,
    commissionPct: affiliate.commissionPct ?? data.settings.commissionPct,
    discountPct: affiliate.discountPct ?? data.settings.discountPct,
    clicks: affiliate.clicks,
    ...totals,
    recentOrders: data.orders
      .filter(o => o.affiliateId === affiliate.id)
      .slice(-25)
      .reverse()
      .map(o => ({
        date: o.createdAt,
        sale: money(o.commissionBase),
        commission: money(o.commission),
      })),
    payouts: data.payouts
      .filter(p => p.affiliateId === affiliate.id)
      .reverse()
      .map(p => ({ date: p.paidAt, amount: money(p.amount) })),
  };
}

/* ------------------------------------------------------------------ */
/* Order attribution (Stripe checkout success page + webhook)           */
/* ------------------------------------------------------------------ */

export type AttributableSession = {
  id: string;
  livemode?: boolean;
  payment_status?: string;
  amount_subtotal?: number | null;
  metadata?: Record<string, string> | null;
  total_details?: {
    amount_discount?: number | null;
    breakdown?: {
      discounts?: Array<{
        discount?: {
          promotion_code?: string | { id?: string } | null;
        } | null;
      }>;
    } | null;
  } | null;
};

export async function recordAffiliateOrder(
  session: AttributableSession,
  source: "success-page" | "webhook"
) {
  const paid =
    session.payment_status === "paid" ||
    session.payment_status === "no_payment_required";
  if (!paid) return null;
  const promoIds = (session.total_details?.breakdown?.discounts ?? [])
    .map(d => d.discount?.promotion_code)
    .map(p => (typeof p === "string" ? p : p?.id))
    .filter((id): id is string => Boolean(id));
  const metaCode = normalizeCode(session.metadata?.affiliate_code ?? "");
  if (!promoIds.length && !metaCode) return null;

  return updateAffiliateData(data => {
    if (data.orders.some(o => o.sessionId === session.id)) return null;
    // A promo code typed at checkout wins over the referral cookie.
    const affiliate =
      data.affiliates.find(
        a => a.stripePromotionCodeId && promoIds.includes(a.stripePromotionCodeId)
      ) ??
      data.affiliates.find(a => a.status === "approved" && a.code === metaCode);
    if (!affiliate) return null;
    const subtotal = Math.max(0, session.amount_subtotal ?? 0);
    const discount = Math.max(0, session.total_details?.amount_discount ?? 0);
    const commissionBase = Math.max(0, subtotal - discount);
    const commissionPct = affiliate.commissionPct ?? data.settings.commissionPct;
    const order = {
      sessionId: session.id,
      affiliateId: affiliate.id,
      code: affiliate.code ?? "",
      livemode: session.livemode === true,
      subtotal,
      discount,
      commissionBase,
      commissionPct,
      commission: Math.round((commissionBase * commissionPct) / 100),
      createdAt: new Date().toISOString(),
      source,
    };
    data.orders.push(order);
    return order;
  });
}

/* ------------------------------------------------------------------ */
/* Admin                                                                */
/* ------------------------------------------------------------------ */

export async function adminOverview() {
  const data = await readAffiliateData();
  return {
    settings: data.settings,
    promoMode: promoMode(),
    siteUrl: publicSiteUrl(),
    affiliates: data.affiliates
      .slice()
      .reverse()
      .map(a => ({
        id: a.id,
        name: a.name,
        email: a.email,
        paypalEmail: a.paypalEmail,
        socials: a.socials,
        note: a.note,
        status: a.status,
        createdAt: a.createdAt,
        decidedAt: a.decidedAt ?? null,
        code: a.code ?? null,
        promoMode: a.promoMode ?? null,
        hasStripeCode: Boolean(a.stripePromotionCodeId),
        commissionPct: a.commissionPct ?? null,
        discountPct: a.discountPct ?? null,
        clicks: a.clicks,
        referralLink: a.code ? `${publicSiteUrl()}/?ref=${a.code}` : null,
        statsLink: `${publicSiteUrl()}/affiliates/stats/${a.statsToken}`,
        ...totalsFor(data, a.id),
      })),
    payouts: data.payouts
      .slice()
      .reverse()
      .map(p => ({
        ...p,
        amount: money(p.amount),
        affiliateName: data.affiliates.find(a => a.id === p.affiliateId)?.name ?? "",
      })),
  };
}

export async function saveSettings(input: Partial<AffiliateSettings>) {
  return updateAffiliateData(data => {
    if (input.commissionPct !== undefined)
      data.settings.commissionPct = clampPct(input.commissionPct);
    if (input.discountPct !== undefined)
      data.settings.discountPct = clampPct(input.discountPct);
    if (input.cookieDays !== undefined)
      data.settings.cookieDays = Math.min(365, Math.max(1, Math.round(input.cookieDays)));
    return data.settings;
  });
}

export async function approveAffiliate(id: string, requestedCode?: string) {
  const snapshot = await readAffiliateData();
  const affiliate = snapshot.affiliates.find(a => a.id === id);
  if (!affiliate) throw new Error("Affiliate not found");
  if (affiliate.status === "approved") return affiliate;
  const taken = new Set(
    snapshot.affiliates.filter(a => a.id !== id && a.code).map(a => a.code!)
  );
  let code = requestedCode ? normalizeCode(requestedCode) : "";
  if (code && (code.length < 3 || code.length > 20)) throw new Error("Code must be 3 to 20 letters or numbers");
  if (code && taken.has(code)) throw new Error("That code is already used");
  if (!code) code = affiliate.code ?? suggestCode(affiliate.name, taken);
  const { commissionPct, discountPct } = snapshot.settings;
  const mode = promoMode();

  let stripePromotionCodeId: string | undefined;
  let stripeCouponId: string | undefined;
  if (mode !== "dry-run") {
    stripeCouponId = await ensureCoupon(discountPct);
    stripePromotionCodeId = await createPromotionCode({
      code,
      couponId: stripeCouponId,
      affiliateId: affiliate.id,
    });
  }

  return updateAffiliateData(data => {
    const a = data.affiliates.find(x => x.id === id)!;
    a.status = "approved";
    a.decidedAt = new Date().toISOString();
    a.code = code;
    a.promoMode = mode;
    a.commissionPct = commissionPct;
    a.discountPct = discountPct;
    a.stripeCouponId = stripeCouponId;
    a.stripePromotionCodeId = stripePromotionCodeId;
    return a;
  });
}

export async function rejectAffiliate(id: string) {
  const snapshot = await readAffiliateData();
  const affiliate = snapshot.affiliates.find(a => a.id === id);
  if (!affiliate) throw new Error("Affiliate not found");
  if (affiliate.stripePromotionCodeId && promoMode() !== "dry-run") {
    await deactivatePromotionCode(affiliate.stripePromotionCodeId).catch(err =>
      console.error("[Affiliates] could not deactivate promo code", err)
    );
  }
  return updateAffiliateData(data => {
    const a = data.affiliates.find(x => x.id === id)!;
    a.status = "rejected";
    a.decidedAt = new Date().toISOString();
    return a;
  });
}

export async function markPayoutPaid(input: {
  affiliateId: string;
  amount: number;
  note: string;
}) {
  const cents = Math.round(input.amount * 100);
  if (!Number.isFinite(cents) || cents <= 0) throw new Error("Enter an amount");
  return updateAffiliateData(data => {
    if (!data.affiliates.some(a => a.id === input.affiliateId))
      throw new Error("Affiliate not found");
    const payout = {
      id: newPayoutId(),
      affiliateId: input.affiliateId,
      amount: cents,
      note: input.note.trim().slice(0, 300),
      paidAt: new Date().toISOString(),
    };
    data.payouts.push(payout);
    return payout;
  });
}

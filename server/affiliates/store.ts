/**
 * Affiliate program storage.
 *
 * Same approach as the newsletter fallback: Hostinger has no MySQL, so all
 * affiliate data lives in one JSON file in DATA_DIR (default ../wkc-data,
 * outside the app folder so a redeploy does not wipe it). Writes are queued
 * and atomic (write a temp file, then rename). On Cloudflare Workers the
 * same document lives in KV instead (see server/_core/docStore.ts).
 */
import path from "node:path";
import { randomBytes, randomUUID } from "node:crypto";
import { dataDir, docStore } from "../_core/docStore";

export type AffiliateStatus = "pending" | "approved" | "rejected";
export type PromoMode = "stripe-test" | "stripe-live" | "dry-run";

export type Affiliate = {
  id: string;
  name: string;
  email: string;
  paypalEmail: string;
  socials: string;
  note: string;
  status: AffiliateStatus;
  createdAt: string;
  decidedAt?: string;
  /** Referral + promo code, e.g. JAKE10. Set on approval. */
  code?: string;
  /** Secret for the private stats link. */
  statsToken: string;
  /** Stripe promotion code id (promo_...) and the coupon behind it. */
  stripePromotionCodeId?: string;
  stripeCouponId?: string;
  promoMode?: PromoMode;
  /** Rates locked in when the affiliate was approved. */
  commissionPct?: number;
  discountPct?: number;
  clicks: number;
};

export type AffiliateOrder = {
  sessionId: string;
  affiliateId: string;
  code: string;
  livemode: boolean;
  /** Cents. Subtotal before discount, discount, and the commission base. */
  subtotal: number;
  discount: number;
  commissionBase: number;
  commissionPct: number;
  commission: number;
  createdAt: string;
  source: "success-page" | "webhook";
};

export type AffiliatePayout = {
  id: string;
  affiliateId: string;
  /** Cents. */
  amount: number;
  note: string;
  paidAt: string;
};

export type AffiliateSettings = {
  commissionPct: number;
  discountPct: number;
  cookieDays: number;
};

export type AffiliateData = {
  settings: AffiliateSettings;
  affiliates: Affiliate[];
  orders: AffiliateOrder[];
  payouts: AffiliatePayout[];
};

export const DEFAULT_SETTINGS: AffiliateSettings = {
  commissionPct: 10,
  discountPct: 10,
  cookieDays: 30,
};

export function affiliateStorePath() {
  return path.join(dataDir(), "affiliates.json");
}

function empty(): AffiliateData {
  return {
    settings: { ...DEFAULT_SETTINGS },
    affiliates: [],
    orders: [],
    payouts: [],
  };
}

let queue: Promise<unknown> = Promise.resolve();

function serialized<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

async function readRaw(): Promise<AffiliateData> {
  const raw = await docStore().read("affiliates.json");
  if (raw === null) return empty();
  const parsed = JSON.parse(raw) as Partial<AffiliateData>;
  return {
    settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
    affiliates: parsed.affiliates ?? [],
    orders: parsed.orders ?? [],
    payouts: parsed.payouts ?? [],
  };
}

async function writeRaw(data: AffiliateData) {
  await docStore().write("affiliates.json", `${JSON.stringify(data, null, 2)}\n`);
}

/** Read a consistent snapshot. */
export function readAffiliateData() {
  return serialized(readRaw);
}

/** Read, change and save in one queued step. */
export function updateAffiliateData<T>(fn: (data: AffiliateData) => T | Promise<T>) {
  return serialized(async () => {
    const data = await readRaw();
    const result = await fn(data);
    await writeRaw(data);
    return result;
  });
}

export function newAffiliateId() {
  return randomUUID();
}

export function newStatsToken() {
  return randomBytes(24).toString("base64url");
}

export function newPayoutId() {
  return randomUUID();
}

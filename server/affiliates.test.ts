import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import {
  adminOverview,
  affiliateStats,
  applyAsAffiliate,
  approveAffiliate,
  checkAdminPassword,
  markPayoutPaid,
  promoMode,
  recordAffiliateOrder,
  saveSettings,
} from "./affiliates/service";
import { readAffiliateData } from "./affiliates/store";

describe("affiliate program", () => {
  beforeEach(() => {
    process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "wk-aff-"));
    delete process.env.STRIPE_SECRET_KEY;
    process.env.AFFILIATE_ADMIN_PASSWORD = "correct horse battery";
  });

  it("never makes live Stripe codes unless switched on", () => {
    process.env.STRIPE_SECRET_KEY = "sk_live_example";
    delete process.env.AFFILIATE_LIVE_PROMO_CODES;
    expect(promoMode()).toBe("dry-run");
    process.env.STRIPE_SECRET_KEY = "sk_test_example";
    expect(promoMode()).toBe("stripe-test");
    delete process.env.STRIPE_SECRET_KEY;
    expect(promoMode()).toBe("dry-run");
  });

  it("checks the admin password from the environment", () => {
    expect(checkAdminPassword("correct horse battery")).toBe(true);
    expect(checkAdminPassword("wrong")).toBe(false);
  });

  it("applies, approves with default 10%/10%, attributes once, and tracks payouts", async () => {
    await applyAsAffiliate({
      name: "Jake Rider",
      email: "Jake@Example.com",
      paypalEmail: "jake-pay@example.com",
      socials: "@jake",
      note: "PCB local",
    });
    let data = await readAffiliateData();
    expect(data.settings.commissionPct).toBe(10);
    expect(data.settings.discountPct).toBe(10);
    const id = data.affiliates[0].id;
    const approved = await approveAffiliate(id, "jake10");
    expect(approved.code).toBe("JAKE10");
    expect(approved.promoMode).toBe("dry-run");

    const session = {
      id: "cs_test_123",
      payment_status: "paid",
      amount_subtotal: 6800,
      metadata: { affiliate_code: "JAKE10" },
      total_details: { amount_discount: 680 },
    };
    const order = await recordAffiliateOrder(session, "success-page");
    expect(order?.commission).toBe(612); // 10% of $61.20
    expect(await recordAffiliateOrder(session, "webhook")).toBeNull();

    await markPayoutPaid({ affiliateId: id, amount: 6.12, note: "PayPal 1" });
    const overview = await adminOverview();
    expect(overview.affiliates[0].owed).toBe(0);
    expect(overview.affiliates[0].sales).toBe(61.2);

    data = await readAffiliateData();
    const stats = await affiliateStats(data.affiliates[0].statsToken);
    expect(stats?.orders).toBe(1);
    expect(stats?.referralLink).toContain("?ref=JAKE10");
    expect(await affiliateStats("not-a-real-token-at-all")).toBeNull();
  });

  it("keeps settings in range", async () => {
    const s = await saveSettings({ commissionPct: 150, discountPct: -5, cookieDays: 30 });
    expect(s.commissionPct).toBe(90);
    expect(s.discountPct).toBe(0);
  });
});

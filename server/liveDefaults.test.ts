import { describe, expect, it } from "vitest";
import { applyLiveDefaults } from "./_core/liveDefaults";

describe("live defaults", () => {
  it("does nothing for a test key (preview) or outside production", () => {
    const test = { NODE_ENV: "production", STRIPE_SECRET_KEY: "sk_test_x" } as NodeJS.ProcessEnv;
    expect(applyLiveDefaults(test)).toEqual([]);
    expect(test.AFFILIATE_LIVE_PROMO_CODES).toBeUndefined();
    const dev = { NODE_ENV: "development", STRIPE_SECRET_KEY: "sk_live_x" } as NodeJS.ProcessEnv;
    expect(applyLiveDefaults(dev)).toEqual([]);
  });
  it("turns the launch flags on for a live key, never overriding the host env", () => {
    const env = {
      NODE_ENV: "production",
      STRIPE_SECRET_KEY: "sk_live_x",
      CHECKOUT_SHIPS_WITHIN_ESTIMATE: "false",
    } as NodeJS.ProcessEnv;
    applyLiveDefaults(env);
    expect(env.COMFORT_COLORS_CATALOG).toBe("true");
    expect(env.AFFILIATE_LIVE_PROMO_CODES).toBe("true");
    expect(env.CHECKOUT_SHIPS_WITHIN_ESTIMATE).toBe("false");
    expect(env.AFFILIATE_ADMIN_PASSWORD).toBeUndefined();
  });
});

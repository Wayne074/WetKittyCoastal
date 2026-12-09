/**
 * Store-launch defaults for the LIVE store (Dec 8, 2026, approved by Wayne).
 *
 * Applied only when NODE_ENV=production AND the Stripe key is a LIVE key, and
 * only for flags that are not already set in the host's environment (a value
 * set in Hostinger always wins, including "false"). The preview and any
 * test-key build never get these, so test-mode behaviour is unchanged.
 * Holds no secrets: AFFILIATE_ADMIN_PASSWORD must come from the host env.
 */
const LIVE_DEFAULTS: Record<string, string> = {
  COMFORT_COLORS_CATALOG: "true",
  CHECKOUT_SHIPS_WITHIN_ESTIMATE: "true",
  AFFILIATE_LIVE_PROMO_CODES: "true",
};

export function applyLiveDefaults(env: NodeJS.ProcessEnv = process.env) {
  const key = env.STRIPE_SECRET_KEY?.trim() ?? "";
  if (env.NODE_ENV !== "production" || !/^(sk|rk)_live_/.test(key)) return [];
  const applied: string[] = [];
  for (const [name, value] of Object.entries(LIVE_DEFAULTS)) {
    if (env[name] === undefined || env[name] === "") {
      env[name] = value;
      applied.push(name);
    }
  }
  return applied;
}

applyLiveDefaults();

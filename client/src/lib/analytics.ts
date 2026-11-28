/**
 * GA4 ecommerce events (gtag is loaded in index.html, ID G-S3T6X339RM).
 * Every call is a no-op if gtag is missing or blocked.
 */
type GaItem = {
  item_id: string;
  item_name: string;
  item_variant?: string;
  item_category?: string;
  price?: number;
  quantity?: number;
};

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

function send(event: string, params: Record<string, unknown>) {
  try {
    window.gtag?.("event", event, params);
  } catch {
    // analytics must never break the shop
  }
}

function value(items: GaItem[]) {
  return Math.round(items.reduce((sum, item) => sum + (item.price ?? 0) * (item.quantity ?? 1), 0) * 100) / 100;
}

export function trackViewItem(item: GaItem, currency = "USD") {
  send("view_item", { currency, value: item.price ?? 0, items: [item] });
}

export function trackAddToCart(item: GaItem, currency = "USD") {
  send("add_to_cart", { currency, value: value([item]), items: [item] });
}

export function trackBeginCheckout(items: GaItem[], currency = "USD") {
  send("begin_checkout", { currency, value: value(items), items });
}

const PURCHASE_KEY = "wk:ga-purchases";

/** Sends purchase once per Stripe session, even if the page is reloaded. */
export function trackPurchase(order: {
  transactionId: string;
  currency: string;
  value: number;
  shipping?: number;
  tax?: number;
  items: GaItem[];
}) {
  try {
    const sent: string[] = JSON.parse(localStorage.getItem(PURCHASE_KEY) || "[]");
    if (sent.includes(order.transactionId)) return;
    localStorage.setItem(PURCHASE_KEY, JSON.stringify([...sent.slice(-20), order.transactionId]));
  } catch {
    // storage unavailable: still send once for this page view
  }
  send("purchase", {
    transaction_id: order.transactionId,
    currency: order.currency,
    value: order.value,
    shipping: order.shipping ?? 0,
    tax: order.tax ?? 0,
    items: order.items,
  });
}

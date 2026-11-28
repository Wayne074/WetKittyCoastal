export { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";

/** The shop is live. (The old private-preview unlock was removed.) */
export const SHOP_OPEN = true;

// Generate login URL at runtime so redirect URI reflects the current origin.
export const getLoginUrl = () => {
  const oauthPortalUrl = import.meta.env.VITE_OAUTH_PORTAL_URL;
  const appId = import.meta.env.VITE_APP_ID;
  const redirectUri = `${window.location.origin}/api/oauth/callback`;
  const state = btoa(redirectUri);

  const url = new URL(`${oauthPortalUrl}/app-auth`);
  url.searchParams.set("appId", appId);
  url.searchParams.set("redirectUri", redirectUri);
  url.searchParams.set("state", state);
  url.searchParams.set("type", "signIn");

  return url.toString();
};

/** Customer support inbox (shown sitewide). */
export const SUPPORT_EMAIL = "bigcat@wetkittycoastal.com";

/** Shipping, matching what Stripe Checkout charges. */
export const SHIPPING_SUMMARY =
  "$5.99 flat shipping, free on orders over $100. Made to order and delivered in about 5–12 business days.";

const SITE_ORIGIN = "https://wetkittycoastal.com";

function absoluteUrl(pathOrUrl?: string) {
  if (!pathOrUrl) return SITE_ORIGIN + "/";
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  if (typeof window !== "undefined" && pathOrUrl.startsWith("/")) {
    return SITE_ORIGIN + pathOrUrl;
  }
  return pathOrUrl;
}

function canonicalPath() {
  if (typeof window === "undefined") return SITE_ORIGIN + "/";
  const path = window.location.pathname || "/";
  return SITE_ORIGIN + (path.endsWith("/") && path !== "/" ? path.slice(0, -1) : path);
}

/** Set the page title, description, canonical, Open Graph and Twitter tags. */
export function setPageMeta(title: string, description?: string, image?: string) {
  if (typeof document === "undefined") return;
  document.title = title;
  const set = (selector: string, attr: string, key: string, content: string) => {
    let el = document.querySelector(selector);
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.setAttribute("content", content);
  };
  const url = canonicalPath();
  let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement("link");
    link.rel = "canonical";
    document.head.appendChild(link);
  }
  link.href = url;

  if (description) {
    set('meta[name="description"]', "name", "description", description);
    set('meta[property="og:description"]', "property", "og:description", description);
    set('meta[name="twitter:description"]', "name", "twitter:description", description);
  }
  set('meta[property="og:title"]', "property", "og:title", title);
  set('meta[property="og:url"]', "property", "og:url", url);
  set('meta[property="og:type"]', "property", "og:type", "website");
  set('meta[property="og:site_name"]', "property", "og:site_name", "Wet Kitty Coastal");
  set('meta[name="twitter:card"]', "name", "twitter:card", "summary_large_image");
  set('meta[name="twitter:title"]', "name", "twitter:title", title);
  if (image) {
    const img = absoluteUrl(image);
    set('meta[property="og:image"]', "property", "og:image", img);
    set('meta[name="twitter:image"]', "name", "twitter:image", img);
  }
}

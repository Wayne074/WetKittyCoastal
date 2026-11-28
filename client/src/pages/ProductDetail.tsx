import { setPageMeta } from "@/const";
import { useEffect, useMemo, useState } from "react";
import {
  Share2,
  ShoppingBag,
  ChevronRight,
  Truck,
  Shield,
  Ruler,
  Gift,
} from "lucide-react";
import { Link, useRoute, useSearch } from "wouter";
import SmartImage from "@/components/SmartImage";
import { sizeGuideKey } from "@shared/commerce/sizeGuide";
import { trackAddToCart, trackViewItem } from "@/lib/analytics";
import { holidayNote } from "@/lib/holiday";
import { customerDescription } from "@shared/commerce/copy";
import { trpc } from "@/lib/trpc";
import { useCart } from "@/contexts/CartContext";
import { toast } from "sonner";
import { PawLoader, WaveSeparator } from "@/components/brand";

export default function ProductDetail() {
  const [, params] = useRoute("/products/:handle");
  const search = useSearch();
  const productId = params?.handle;
  const club = new URLSearchParams(search).get("club");
  const [selection, setSelection] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState(1);
  const [needsPick, setNeedsPick] = useState(false);
  const [imageIndex, setImageIndex] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);

  const { data: product, isLoading } = trpc.commerce.products.byHandle.useQuery(
    { handle: productId || "" },
    { enabled: !!productId }
  );
  const { addItem } = useCart();

  const description = useMemo(() => {
    if (!product) return "";
    const voice =
      club === "women"
        ? true
        : club === "men"
          ? false
          : product.productType === "women";
    const print = selection.Print;
    return customerDescription({
      title: product.title,
      backPrint: print ? /back/i.test(print) : /\bback\b/i.test(product.title),
      womensCut: voice,
    });
  }, [product, club, selection.Print]);

  useEffect(() => {
    if (!product) return;
    setPageMeta(
      `${product.title} | Wet Kitty Coastal`,
      /business days/i.test(description)
        ? description
        : `${description} Made to order; arrives in about 5–12 business days.`,
      product.images?.[0]?.url
    );
  }, [product?.id]);

  // GA4 view_item, once per product.
  useEffect(() => {
    if (!product) return;
    trackViewItem(
      {
        item_id: product.id,
        item_name: product.title,
        item_category: product.productType ?? undefined,
        price: Number.parseFloat(product.priceRange.min.amount),
      },
      product.priceRange.min.currencyCode
    );
  }, [product?.id]);

  // Preselect the first available variant's color/print, but never the size:
  // the shopper has to pick a size before adding to the cart.
  useEffect(() => {
    if (!product) return;
    const first =
      product.variants.find(v => v.availableForSale) ?? product.variants[0];
    setSelection(
      Object.fromEntries(
        (first?.selectedOptions ?? [])
          .filter(o => !/^size$/i.test(o.name))
          .map(o => [o.name, String(o.value)])
      )
    );
    setNeedsPick(false);
    setImageIndex(0);
    setImageFailed(false);
  }, [product?.id]);

  /** Exact variant for the current picks, or undefined until all are chosen. */
  const variant = useMemo(() => {
    if (!product) return undefined;
    return product.variants.find(v =>
      v.selectedOptions.every(o => selection[o.name] === String(o.value))
    );
  }, [product, selection]);

  const missingOptions = useMemo(() => {
    if (!product) return [] as string[];
    return (product.options || [])
      .filter(option => option.values.length > 1 && !selection[option.name])
      .map(option => option.name);
  }, [product, selection]);

  const chooseOption = (name: string, value: string) => {
    if (!product) return;
    const next = { ...selection, [name]: value };
    setNeedsPick(false);
    // Keep the picks that still form a real variant with the new value;
    // drop the ones that don't (the shopper re-picks them).
    const compatible = (picks: Record<string, string>) =>
      product.variants.some(
        v =>
          v.availableForSale &&
          Object.entries(picks).every(([key, val]) =>
            v.selectedOptions.some(o => o.name === key && String(o.value) === val)
          )
      );
    let picks: Record<string, string> = { [name]: value };
    for (const [key, val] of Object.entries(next)) {
      if (key === name) continue;
      const trial = { ...picks, [key]: val };
      if (compatible(trial)) picks = trial;
    }
    setSelection(picks);
    const match = product.variants.find(v =>
      Object.entries(picks).every(([key, val]) =>
        v.selectedOptions.some(o => o.name === key && String(o.value) === val)
      )
    );
    if (match && name !== "Size") {
      const imageUrl = match.image?.url;
      const idx = imageUrl
        ? (product.images || []).findIndex(img => img.url === imageUrl)
        : -1;
      if (idx >= 0) setImageIndex(idx);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <PawLoader size="lg" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div
            className="w-20 h-20 mx-auto mb-6 rounded-2xl flex items-center justify-center"
            style={{ background: "rgba(21, 154, 153, 0.06)" }}
          >
            <span
              className="text-2xl font-bold"
              style={{
                color: "var(--teal)",
                fontFamily: "var(--font-display)",
              }}
            >
              WK
            </span>
          </div>
          <h2
            className="text-lg font-bold text-foreground mb-2"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Product Not Found
          </h2>
          <p className="text-sm text-muted-foreground mb-6">
            This product may have been removed or the link is incorrect.
          </p>
          <a
            href="/collections/apparel"
            className="btn btn-primary inline-flex"
          >
            Browse Collections
          </a>
        </div>
      </div>
    );
  }

  const images = product.images || [];
  const currentImage = images[imageIndex];

  const handleAddToCart = async () => {
    if (!variant || missingOptions.length) {
      setNeedsPick(true);
      return;
    }
    if (variant) {
      try {
        await addItem(variant.id, quantity);
        trackAddToCart(
          {
            item_id: variant.id,
            item_name: product.title,
            item_variant: variant.title,
            item_category: product.productType ?? undefined,
            price: Number.parseFloat(variant.price.amount),
            quantity,
          },
          variant.price.currencyCode
        );
        toast.success(`Added ${quantity} to cart!`);
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "That item could not be added."
        );
      }
    }
  };

  const handleShare = async () => {
    const url = `https://wetkittycoastal.com/products/${product.handle}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: product.title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch {
      // share sheet dismissed
    }
  };
  const guideKey = sizeGuideKey(product.title);
  const holiday = holidayNote();
  const shownPrice = variant?.price ?? product.priceRange.min;

  return (
    <div className="min-h-screen">
      {/* Breadcrumb */}
      <div className="border-b border-border/50">
        <div className="container py-3">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <a href="/" className="hover:text-foreground transition-colors">
              Home
            </a>
            <ChevronRight className="w-3 h-3" />
            <a
              href="/collections/apparel"
              className="hover:text-foreground transition-colors"
            >
              Collections
            </a>
            <ChevronRight className="w-3 h-3" />
            <span className="text-foreground font-medium truncate">
              {product.title}
            </span>
          </div>
        </div>
      </div>

      <div className="container py-8 md:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-14">
          {/* ─── IMAGE GALLERY ─── */}
          <div className="space-y-3">
            <div
              className="aspect-square rounded-2xl overflow-hidden flex items-center justify-center"
              style={{
                background: "#fff",
                border: "1px solid rgba(21, 154, 153, 0.08)",
              }}
            >
              {currentImage && !imageFailed ? (
                <SmartImage
                  urls={[
                    currentImage.url,
                    ...images.filter((_, i) => i !== imageIndex).map(img => img.url),
                  ]}
                  alt={currentImage.altText || product.title}
                  width={800}
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  priority={imageIndex === 0}
                  className="w-full h-full object-contain"
                />
              ) : (
                <span
                  className="text-6xl font-bold"
                  style={{
                    color: "var(--teal)",
                    fontFamily: "var(--font-display)",
                    opacity: 0.3,
                  }}
                >
                  WK
                </span>
              )}
            </div>

            {/* Thumbnails */}
            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {images.map((img: any, idx: number) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setImageIndex(idx)}
                    aria-label={`Show image ${idx + 1} of ${images.length}`}
                    aria-pressed={idx === imageIndex}
                    className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 transition-all duration-200"
                    style={{
                      border:
                        idx === imageIndex
                          ? "2px solid var(--teal)"
                          : "1px solid var(--border)",
                      opacity: idx === imageIndex ? 1 : 0.6,
                    }}
                  >
                    <SmartImage
                      urls={[img.url]}
                      alt=""
                      width={160}
                      className="w-full h-full object-contain bg-white"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ─── PRODUCT INFO ─── */}
          <div>
            <span
              className="text-[10px] font-bold tracking-[0.2em] uppercase mb-3 block"
              style={{ color: "var(--teal)" }}
            >
              Wet Kitty Coastal
            </span>
            <h1
              className="text-2xl md:text-3xl font-bold text-foreground mb-3"
              style={{ fontFamily: "var(--font-editorial)", lineHeight: 1.2 }}
            >
              {product.title}
            </h1>

            {/* Price */}
            <div className="flex items-baseline gap-3 mb-5">
              <span
                className="text-2xl font-bold"
                style={{ color: "var(--teal)" }}
              >
                ${shownPrice.amount}
              </span>
              {variant?.compareAtPrice && (
                <span className="text-base text-muted-foreground line-through">
                  ${variant.compareAtPrice.amount}
                </span>
              )}
              {variant?.compareAtPrice && (
                <span className="text-xs font-semibold uppercase tracking-wide text-[var(--teal)]">
                  Grand Opening Sale
                </span>
              )}
              <span className="text-xs text-muted-foreground uppercase">
                {shownPrice.currencyCode}
              </span>
            </div>

            {/* Description */}
            <p className="text-sm text-muted-foreground leading-relaxed mb-6">
              {description}
            </p>

            {/* Variants — one picker per option (Color, Size, …) */}
            {(product.options || [])
              .filter(option => option.values.length > 1)
              .map(option => (
                <div
                  className="mb-6"
                  key={option.name}
                  role="group"
                  aria-labelledby={`opt-${option.name}`}
                >
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <span
                      id={`opt-${option.name}`}
                      className="text-[10px] font-bold tracking-[0.2em] uppercase text-muted-foreground block"
                    >
                      {option.name}
                      {selection[option.name] ? (
                        <span className="ml-2 normal-case tracking-normal text-foreground/80">
                          {selection[option.name]}
                        </span>
                      ) : /^size$/i.test(option.name) ? (
                        <span className="ml-2 normal-case tracking-normal text-foreground/80">
                          Select a size
                        </span>
                      ) : null}
                    </span>
                    {/^size$/i.test(option.name) && guideKey ? (
                      <Link
                        href={`/size-guide#${guideKey}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-teal underline underline-offset-2"
                      >
                        <Ruler className="h-3.5 w-3.5" aria-hidden="true" />
                        Size guide
                      </Link>
                    ) : null}
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    {option.values.map(value => {
                      const active = selection[option.name] === value;
                      const available = product.variants.some(
                        v =>
                          v.availableForSale &&
                          v.selectedOptions.some(
                            o =>
                              o.name === option.name &&
                              String(o.value) === value
                          )
                      );
                      return (
                        <button
                          key={value}
                          type="button"
                          disabled={!available}
                          aria-pressed={active}
                          onClick={() => chooseOption(option.name, value)}
                          className="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
                          style={{
                            border: active
                              ? "2px solid var(--teal)"
                              : "1px solid var(--border)",
                            background: active
                              ? "rgba(21, 154, 153, 0.06)"
                              : "transparent",
                            color: active ? "var(--teal)" : "var(--foreground)",
                          }}
                        >
                          {value}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

            {/* Quantity & Actions */}
            <div className="mb-6">
              <label className="text-[10px] font-bold tracking-[0.2em] uppercase text-muted-foreground mb-3 block">
                Quantity
              </label>
              <div className="flex items-center gap-1 mb-5">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-11 h-11 rounded-lg border border-border flex items-center justify-center hover:bg-muted transition-colors text-foreground"
                >
                  −
                </button>
                <span
                  className="w-12 h-11 flex items-center justify-center font-bold text-foreground"
                  aria-live="polite"
                  aria-label={`Quantity ${quantity}`}
                >
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity(Math.min(99, quantity + 1))}
                  className="w-11 h-11 rounded-lg border border-border flex items-center justify-center hover:bg-muted transition-colors text-foreground"
                >
                  +
                </button>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  aria-describedby={needsPick ? "pick-hint" : undefined}
                  className="btn btn-primary flex-1"
                >
                  <ShoppingBag className="w-4 h-4 mr-2" aria-hidden="true" />
                  Add to Cart
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  aria-label={`Share ${product.title}`}
                  className="w-12 h-12 rounded-xl flex items-center justify-center border border-border hover:bg-muted transition-colors"
                >
                  <Share2 className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
                </button>
              </div>
              {needsPick && missingOptions.length > 0 ? (
                <p id="pick-hint" role="alert" className="mt-3 text-sm font-semibold text-[#9a2b1f]">
                  Please select a {missingOptions.map(o => o.toLowerCase()).join(" and ")} first.
                </p>
              ) : null}
            </div>

            {/* Trust Signals */}
            <div className="border-t border-border/50 pt-5 space-y-3">
              {[
                {
                  icon: Truck,
                  text: "$5.99 shipping, free on orders over $100",
                },
                {
                  icon: Shield,
                  text: "Made to order just for you. Arrives in about 5–12 business days",
                },
                ...(holiday ? [{ icon: Gift, text: holiday }] : []),
              ].map(({ icon: Icon, text }) => (
                <div
                  key={text}
                  className="flex items-center gap-3 text-xs text-muted-foreground"
                >
                  <Icon
                    className="w-4 h-4 flex-shrink-0"
                    style={{ color: "var(--teal)" }}
                  />
                  {text}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <WaveSeparator />

      {/* ─── JSON-LD Schema for Google Shopping ─── */}
      {product && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Product",
              name: product.title,
              description,
              url: `https://wetkittycoastal.com/products/${product.handle}`,
              image: images.map((img: any) => img.url),
              brand: { "@type": "Brand", name: "Wet Kitty Coastal" },
              offers: {
                "@type": "Offer",
                price: shownPrice.amount,
                priceCurrency: shownPrice.currencyCode || "USD",
                availability: "https://schema.org/InStock",
                seller: { "@type": "Organization", name: "Wet Kitty Coastal" },
              },
            }),
          }}
        />
      )}
    </div>
  );
}

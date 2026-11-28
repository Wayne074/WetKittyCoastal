import { Link } from "wouter";
import SmartImage from "@/components/SmartImage";

interface PostcardProductCardProps {
  handle: string;
  title: string;
  price: string;
  compareAtPrice?: string;
  imageUrl?: string;
  /** Ordered candidates. The first is the merchandised shot; the rest are fallbacks. */
  imageUrls?: string[];
  tags?: string[];
  /** First-screen cards should not wait on lazy loading. */
  eager?: boolean;
  /** Which club the shopper came from, so the product page can use that voice. */
  club?: "men" | "women";
}

/**
 * Postcard-style product card — feels like a souvenir from the coast.
 * Rounded corners, subtle rotation on hover, stamp-like price badge.
 */
export default function PostcardProductCard({
  handle,
  title,
  price,
  compareAtPrice,
  imageUrl,
  imageUrls,
  tags = [],
  eager = false,
  club,
}: PostcardProductCardProps) {
  const href =
    club === "men" || club === "women"
      ? `/products/${handle}?club=${club}`
      : `/products/${handle}`;
  const photos = (
    imageUrls && imageUrls.length ? imageUrls : imageUrl ? [imageUrl] : []
  ).filter(Boolean);
  const isLimited = tags.some(t => t.toLowerCase().includes("limited"));
  const isNew = tags.some(t => t.toLowerCase().includes("new"));

  return (
    <Link href={href} className="block" aria-label={`${title}, $${price}`}>
      <article className="group relative cursor-pointer">
        {/* Card body */}
        <div
          className="relative overflow-hidden rounded-2xl transition-all duration-500"
          style={{
            boxShadow:
              "0 4px 20px rgba(7, 16, 20, 0.08), 0 1px 4px rgba(7, 16, 20, 0.04)",
            transitionTimingFunction: "var(--ease-out)",
          }}
        >
          {/* Image area */}
          <div className="aspect-[4/5] overflow-hidden relative bg-[#f4f1ea]">
            <SmartImage
              urls={photos.slice(0, 3)}
              alt={title}
              width={400}
              sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
              loading={eager ? "eager" : "lazy"}
              className="w-full h-full object-contain bg-[#f4f1ea] transition-transform duration-700 group-hover:scale-105"
              style={{ transitionTimingFunction: "var(--ease-out)" }}
            />

            {/* Badges */}
            <div className="absolute top-3 left-3 flex flex-col gap-1.5">
              {isLimited && (
                <span
                  className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-white"
                  style={{ background: "var(--ink)" }}
                >
                  Limited
                </span>
              )}
              {isNew && (
                <span
                  className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-white"
                  style={{ background: "var(--teal)" }}
                >
                  New
                </span>
              )}
            </div>
          </div>

          {/* Card footer — the "postcard" feel */}
          <div className="p-4 bg-card border-t border-border/50">
            <h3
              className="text-sm font-bold text-foreground mb-1 min-h-[3.75rem] leading-5 break-words group-hover:text-teal transition-colors duration-300"
              style={{
                fontFamily: "var(--font-display)",
                letterSpacing: "0.02em",
              }}
            >
              {title}
            </h3>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold text-foreground">
                ${price}
              </span>
              {compareAtPrice && (
                <span className="text-sm text-muted-foreground line-through">
                  ${compareAtPrice}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Subtle card lift on hover */}
        <style>{`
          .group:hover > div:first-child {
            transform: translateY(-6px);
            box-shadow: 0 12px 40px rgba(7, 16, 20, 0.12), 0 4px 12px rgba(7, 16, 20, 0.06) !important;
          }
        `}</style>
      </article>
    </Link>
  );
}

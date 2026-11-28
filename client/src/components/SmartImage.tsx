import { useEffect, useState, type ImgHTMLAttributes } from "react";
import { responsiveImage } from "@/lib/images";

type SmartImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "srcSet"> & {
  /** Ordered candidates: the first is preferred, the rest are fallbacks. */
  urls: Array<string | null | undefined>;
  /** Intrinsic width to request when srcset isn't used. */
  width?: number;
  sizes?: string;
  priority?: boolean;
};

/**
 * Image with resized WebP sources and a fallback chain: the resized version,
 * then the original file, then the next candidate. Never stays blank.
 */
export default function SmartImage({
  urls,
  width = 800,
  sizes,
  priority = false,
  alt = "",
  className,
  style,
  ...rest
}: SmartImageProps) {
  const list = urls.filter((url): url is string => Boolean(url));
  const key = list.join("|");
  // attempt 0 = resized of list[0], 1 = original of list[0], 2 = resized of list[1], …
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    setAttempt(0);
    setLoaded(false);
  }, [key]);

  const url = list[Math.floor(attempt / 2)];
  if (!url) {
    return (
      <div
        className={className}
        style={{
          ...style,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(160deg, #0f3a3d 0%, #123e48 100%)",
          color: "rgba(255,255,255,0.8)",
          fontWeight: 700,
          letterSpacing: "0.2em",
        }}
        role="img"
        aria-label={alt}
      >
        WK
      </div>
    );
  }
  const useOriginal = attempt % 2 === 1;
  const { src, srcSet } = useOriginal
    ? { src: url, srcSet: undefined }
    : responsiveImage(url, width);

  return (
    <img
      {...rest}
      key={`${attempt}`}
      src={src}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      alt={alt}
      decoding="async"
      loading={priority ? "eager" : (rest.loading ?? "lazy")}
      fetchPriority={priority ? "high" : undefined}
      onLoad={event => {
        setLoaded(true);
        rest.onLoad?.(event);
      }}
      onError={() => {
        setLoaded(false);
        // Skip the "original" step when it's the same URL as the resized one.
        setAttempt(current =>
          current % 2 === 0 && src === url ? current + 2 : current + 1
        );
      }}
      className={className}
      style={{
        ...style,
        backgroundColor: loaded ? undefined : "#ece6da",
      }}
    />
  );
}

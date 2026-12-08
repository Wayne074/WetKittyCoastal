/**
 * Responsive image sources.
 *
 * - Product photos (print partner CDN PNGs) go through the same-origin
 *   /img resize route as WebP at 400/800/1200 px.
 * - Local lifestyle, mockup and brand images have pre-built WebP files next
 *   to the original (name-640.webp, name-1280.webp, ...).
 * The original URL is always kept as the error fallback.
 */
const PRINT_CDN = /^https:\/\/files\.cdn\.printful\.com\//;

const LOCAL_WIDTHS: Array<[RegExp, number[]]> = [
  [/^\/images\/lifestyle\/hero-sunset\.jpg$/, [640, 1280, 1672]],
  [/^\/images\/lifestyle\/[\w-]+\.jpg$/, [640, 1280]],
  [/^\/images\/mockups\/[\w-]+\.jpg$/, [400, 800]],
  [/^\/images\/cc\/[\w-]+\.jpg$/, [400, 800]],
  [/^\/images\/brand\/wet-kitty-mark\.png$/, [160, 320, 480]],
];

export function resizedUrl(url: string, width: number) {
  if (PRINT_CDN.test(url)) {
    const w = width <= 160 ? 160 : width <= 400 ? 400 : width <= 800 ? 800 : 1200;
    return `/img?src=${encodeURIComponent(url)}&w=${w}`;
  }
  for (const [pattern, widths] of LOCAL_WIDTHS) {
    if (pattern.test(url)) {
      const w = widths.find(candidate => candidate >= width) ?? widths[widths.length - 1];
      return url.replace(/\.(jpg|png)$/, `-${w}.webp`);
    }
  }
  return url;
}

export function responsiveImage(url: string | null | undefined, width = 800) {
  if (!url) return { src: "", srcSet: undefined as string | undefined };
  if (PRINT_CDN.test(url)) {
    return {
      src: resizedUrl(url, width),
      srcSet: [400, 800, 1200]
        .map(w => `${resizedUrl(url, w)} ${w}w`)
        .join(", "),
    };
  }
  for (const [pattern, widths] of LOCAL_WIDTHS) {
    if (pattern.test(url)) {
      return {
        src: resizedUrl(url, width),
        srcSet: widths.map(w => `${resizedUrl(url, w)} ${w}w`).join(", "),
      };
    }
  }
  return { src: url, srcSet: undefined };
}

import { IMAGE_WIDTHS } from "./types";

// Only URLs created from verified Cloudinary records are accepted. No arbitrary
// remote URLs, SVG, query strings, redirects, or user-defined transformations.
const managedUrl = /^https:\/\/res\.cloudinary\.com\/([a-z0-9_-]{1,100})\/image\/upload\/v([0-9]{1,16})\/(usma\/news\/(?:development|preview|production|test)\/[a-f0-9-]{36})\.(jpg|jpeg|png|webp)$/;
export function isManagedImageUrl(src: string): boolean {
  return managedUrl.test(src);
}
export function imageDeliveryUrl(src: string, requestedWidth: number): string {
  const parsed = managedUrl.exec(src);
  if (!parsed) return src;
  const width = IMAGE_WIDTHS.find((size) => size >= requestedWidth) ?? 2400;
  const [, cloud, version, key, format] = parsed;
  return `https://res.cloudinary.com/${cloud}/image/upload/f_auto/q_auto/c_limit,w_${width}/v${version}/${key}.${format}`;
}

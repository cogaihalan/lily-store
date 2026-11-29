export const IMAGE_BASE_URL = "https://img.rentzy.vn";
export const INSTAGRAM_URL = "https://www.instagram.com/tiemdonhahelenn";
export const ITEMS_PER_PAGE = 9;

/**
 * Image CDN dimension presets (`https://img.rentzy.vn/{WxH}/product/...`).
 * Without a dimension the CDN returns a 256x256 center-cropped thumbnail, which
 * looks blurry and cuts off the outfit. All presets are 3:4 to match the
 * `aspect-3/4` image containers.
 */
export const IMAGE_SIZE = {
  /** Product grid card (≈310 css px wide, ~2x DPR). */
  card: "600x800",
  /** Product detail main image (≈600 css px wide). */
  detail: "900x1200",
  /** Product detail gallery thumbnails (≈100 css px wide). */
  thumb: "225x300",
} as const;

export type ImageSize = (typeof IMAGE_SIZE)[keyof typeof IMAGE_SIZE];

export function getImageUrl(path?: string | null, size?: ImageSize): string {
  if (!path) return "";
  const trimmed = path.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  const normalized = trimmed.replace(/^\/+/, "");
  const base = IMAGE_BASE_URL.replace(/\/+$/, "");
  return size ? `${base}/${size}/${normalized}` : `${base}/${normalized}`;
}

export function formatVND(amount?: number | null): string {
  if (typeof amount !== "number" || Number.isNaN(amount)) return "Liên hệ";
  return `${amount.toLocaleString("vi-VN")} ₫`;
}

export const SORT_OPTIONS = [
  { value: "newest", label: "Mới nhất" },
  { value: "bestseller", label: "Bán chạy" },
  { value: "price-asc", label: "Giá thấp - cao" },
  { value: "price-desc", label: "Giá cao - thấp" },
] as const;

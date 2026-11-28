export const IMAGE_BASE_URL = "https://img.rentzy.vn/";
export const INSTAGRAM_URL = "https://www.instagram.com/tiemdonhahelenn";
export const ITEMS_PER_PAGE = 18;

export function getImageUrl(path?: string | null): string {
  if (!path) return "";
  const trimmed = path.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  const normalized = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${IMAGE_BASE_URL}${normalized}`;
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

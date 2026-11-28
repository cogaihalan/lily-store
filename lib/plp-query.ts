import { ITEMS_PER_PAGE } from "@/lib/constants";
import type {
  PLPFilterState,
  PaginatedProductsResult,
  Product,
  SortOption,
} from "@/types/store";

const VALID_SORTS = new Set<SortOption>([
  "newest",
  "bestseller",
  "price-asc",
  "price-desc",
]);

function parseNumberList(raw: string | null): number[] {
  if (!raw) return [];
  const nums = raw
    .split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n > 0);
  return Array.from(new Set(nums));
}

/**
 * Parses Rentzy-style attrs param:
 *   "4:287,381"       -> { 4: [287, 381] }
 *   "4:403-5:293"     -> { 4: [403], 5: [293] }
 */
export function parseAttrsParam(raw: string | null): Record<number, number[]> {
  if (!raw) return {};
  const result: Record<number, number[]> = {};
  const groups = raw.split("-").filter(Boolean);

  for (const group of groups) {
    const [attrIdStr, valuesStr] = group.split(":");
    const attrId = Number(attrIdStr);
    if (!Number.isInteger(attrId) || attrId <= 0 || !valuesStr) continue;
    const valIds = parseNumberList(valuesStr);
    if (valIds.length > 0) {
      result[attrId] = Array.from(new Set([...(result[attrId] ?? []), ...valIds]));
    }
  }

  return result;
}

export function serializeAttrsParam(attrs: Record<number, number[]>): string {
  const parts: string[] = [];
  const sortedKeys = Object.keys(attrs)
    .map(Number)
    .filter((k) => Number.isInteger(k) && k > 0)
    .sort((a, b) => a - b);

  for (const attrId of sortedKeys) {
    const vals = Array.from(new Set(attrs[attrId] ?? [])).sort((a, b) => a - b);
    if (vals.length > 0) {
      parts.push(`${attrId}:${vals.join(",")}`);
    }
  }

  return parts.join("-");
}

export function parsePLPSearchParams(
  searchParams: Pick<URLSearchParams, "get">
): PLPFilterState {
  const categories = parseNumberList(searchParams.get("categories"));
  const brands = parseNumberList(searchParams.get("brands"));
  const attrs = parseAttrsParam(searchParams.get("attrs"));
  const rawSort = searchParams.get("sort") as SortOption | null;
  const sort: SortOption = rawSort && VALID_SORTS.has(rawSort) ? rawSort : "newest";
  const rawPage = Number(searchParams.get("page") ?? "1");
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const q = (searchParams.get("q") ?? "").trim();

  return { categories, brands, attrs, sort, page, q };
}

export function serializePLPParams(state: Partial<PLPFilterState>): string {
  const params = new URLSearchParams();

  if (state.categories && state.categories.length > 0) {
    params.set(
      "categories",
      Array.from(new Set(state.categories)).sort((a, b) => a - b).join(",")
    );
  }

  if (state.brands && state.brands.length > 0) {
    params.set(
      "brands",
      Array.from(new Set(state.brands)).sort((a, b) => a - b).join(",")
    );
  }

  if (state.attrs) {
    const attrsStr = serializeAttrsParam(state.attrs);
    if (attrsStr) params.set("attrs", attrsStr);
  }

  if (state.q && state.q.trim()) {
    params.set("q", state.q.trim());
  }

  if (state.sort && state.sort !== "newest") {
    params.set("sort", state.sort);
  }

  if (state.page && state.page > 1) {
    params.set("page", String(state.page));
  }

  return params.toString();
}

function normalizeVietnamese(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

export function filterAndSortProducts(
  products: Product[],
  filters: PLPFilterState,
  descendantMap: Map<number, Set<number>>
): PaginatedProductsResult {
  // Expand selected category IDs to include all descendants
  let expandedCategoryIds: Set<number> | null = null;
  if (filters.categories.length > 0) {
    expandedCategoryIds = new Set<number>();
    for (const catId of filters.categories) {
      const descendants = descendantMap.get(catId);
      if (descendants) {
        for (const id of descendants) expandedCategoryIds.add(id);
      } else {
        expandedCategoryIds.add(catId);
      }
    }
  }

  const brandSet = filters.brands.length > 0 ? new Set(filters.brands) : null;
  const attrGroups = Object.values(filters.attrs).filter((vals) => vals.length > 0);
  const normalizedQuery = filters.q ? normalizeVietnamese(filters.q) : "";

  const filtered = products.filter((product) => {
    if (expandedCategoryIds) {
      const matchesPrimary = expandedCategoryIds.has(product.categoryId);
      const matchesList = product.categoryIds?.some((id) =>
        expandedCategoryIds!.has(id)
      );
      if (!matchesPrimary && !matchesList) return false;
    }

    if (brandSet) {
      if (!product.brandId || !brandSet.has(product.brandId)) return false;
    }

    if (attrGroups.length > 0) {
      const pAttrs = product.attributeSets ?? [];
      for (const requiredValues of attrGroups) {
        const hasAnyInGroup = requiredValues.some((valId) => pAttrs.includes(valId));
        if (!hasAnyInGroup) return false;
      }
    }

    if (normalizedQuery) {
      const haystack = normalizeVietnamese(
        `${product.name} ${product.productCode}`
      );
      if (!haystack.includes(normalizedQuery)) return false;
    }

    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    switch (filters.sort) {
      case "bestseller": {
        const hotDiff = Number(Boolean(b.isHot)) - Number(Boolean(a.isHot));
        if (hotDiff !== 0) return hotDiff;
        return b.id - a.id;
      }
      case "price-asc": {
        const priceDiff = (a.rentalPrice ?? 0) - (b.rentalPrice ?? 0);
        if (priceDiff !== 0) return priceDiff;
        return b.id - a.id;
      }
      case "price-desc": {
        const priceDiff = (b.rentalPrice ?? 0) - (a.rentalPrice ?? 0);
        if (priceDiff !== 0) return priceDiff;
        return b.id - a.id;
      }
      case "newest":
      default:
        return b.id - a.id;
    }
  });

  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / ITEMS_PER_PAGE));
  const currentPage = Math.min(Math.max(1, filters.page), totalPages);
  const start = (currentPage - 1) * ITEMS_PER_PAGE;
  const items = sorted.slice(start, start + ITEMS_PER_PAGE);

  return { items, total, totalPages, currentPage };
}

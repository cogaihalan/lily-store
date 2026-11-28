"use client";

import { SlidersHorizontal, X } from "lucide-react";
import { ITEMS_PER_PAGE } from "@/lib/constants";
import {
  attributeValueById,
  brandById,
  categoryById,
  getAttributeValueLabel,
} from "@/lib/data";
import { usePLPStore } from "@/stores/use-plp-store";
import type { PLPFilterState, SortOption } from "@/types/store";
import { SortDropdown } from "./SortDropdown";

interface PLPToolbarProps {
  filters: PLPFilterState;
  total: number;
  currentPage: number;
  hasActiveFilters: boolean;
  onSortChange: (sort: SortOption) => void;
  onRemoveCategory: (id: number) => void;
  onRemoveBrand: (id: number) => void;
  onRemoveAttrValue: (groupId: number, valueId: number) => void;
  onClearSearch: () => void;
  onResetAll: () => void;
}

export function PLPToolbar({
  filters,
  total,
  currentPage,
  hasActiveFilters,
  onSortChange,
  onRemoveCategory,
  onRemoveBrand,
  onRemoveAttrValue,
  onClearSearch,
  onResetAll,
}: PLPToolbarProps) {
  const setMobileFilterOpen = usePLPStore((s) => s.setMobileFilterOpen);

  const startIdx = total === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1;
  const endIdx = Math.min(currentPage * ITEMS_PER_PAGE, total);

  return (
    <div className="mb-6 space-y-3">
      {/* Top Row: Count + Mobile Filter Button + Sort Dropdown */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-pink-border/80 bg-white px-4 py-3 shadow-2xs">
        <div className="flex flex-col gap-3 sm:items-center sm:flex-row">
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-xl border border-pink-border bg-pink-surface px-3 py-1.5 text-xs font-bold text-pink-text transition-colors hover:border-pink-primary hover:text-pink-primary lg:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Bộ lọc</span>
          </button>

          <p className="text-xs text-foreground/75 sm:text-sm">
            {total > 0 ? (
              <>
                Hiển thị{" "}
                <span className="font-bold text-pink-text">
                  {startIdx}–{endIdx}
                </span>{" "}
                trên{" "}
                <span className="font-bold text-pink-primary">{total}</span> sản
                phẩm
              </>
            ) : (
              <span className="font-medium text-pink-text">
                Không có sản phẩm nào phù hợp
              </span>
            )}
          </p>
        </div>

        {/* Sort Dropdown */}
        <SortDropdown value={filters.sort} onChange={onSortChange} />
      </div>

      {/* Active Filter Chips */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-pink-text/75">
            Đang lọc:
          </span>

          {filters.q && (
            <button
              type="button"
              onClick={onClearSearch}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-pink-border bg-pink-soft px-3 py-1 text-xs font-semibold text-pink-text transition-colors hover:border-pink-primary hover:text-pink-primary"
            >
              <span>Từ khóa: &ldquo;{filters.q}&rdquo;</span>
              <X className="h-3 w-3" />
            </button>
          )}

          {filters.categories.map((catId) => {
            const cat = categoryById.get(catId);
            return (
              <button
                key={`cat-${catId}`}
                type="button"
                onClick={() => onRemoveCategory(catId)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-pink-border bg-pink-soft px-3 py-1 text-xs font-semibold text-pink-text transition-colors hover:border-pink-primary hover:text-pink-primary"
              >
                <span>{cat?.name ?? `Danh mục #${catId}`}</span>
                <X className="h-3 w-3" />
              </button>
            );
          })}

          {filters.brands.map((brandId) => {
            const brand = brandById.get(brandId);
            return (
              <button
                key={`brand-${brandId}`}
                type="button"
                onClick={() => onRemoveBrand(brandId)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-pink-border bg-pink-soft px-3 py-1 text-xs font-semibold text-pink-text transition-colors hover:border-pink-primary hover:text-pink-primary"
              >
                <span>Hãng: {brand?.name ?? `#${brandId}`}</span>
                <X className="h-3 w-3" />
              </button>
            );
          })}

          {Object.entries(filters.attrs).flatMap(([groupIdStr, valueIds]) => {
            const groupId = Number(groupIdStr);
            return valueIds.map((valId) => {
              const info = attributeValueById.get(valId);
              const label = info
                ? getAttributeValueLabel(info)
                : `Thuộc tính #${valId}`;
              return (
                <button
                  key={`attr-${groupId}-${valId}`}
                  type="button"
                  onClick={() => onRemoveAttrValue(groupId, valId)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-pink-border bg-pink-soft px-3 py-1 text-xs font-semibold text-pink-text transition-colors hover:border-pink-primary hover:text-pink-primary"
                >
                  <span>
                    {info?.groupName ? `${info.groupName}: ` : ""}
                    {label}
                  </span>
                  <X className="h-3 w-3" />
                </button>
              );
            });
          })}

          <button
            type="button"
            onClick={onResetAll}
            className="cursor-pointer px-2 py-1 text-xs font-bold text-pink-primary underline underline-offset-2 hover:text-pink-primary-hover"
          >
            Xóa tất cả
          </button>
        </div>
      )}
    </div>
  );
}

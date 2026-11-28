"use client";

import { PackageOpen } from "lucide-react";
import { FilterSidebar } from "@/components/plp/FilterSidebar";
import { PLPToolbar } from "@/components/plp/PLPToolbar";
import { Pagination } from "@/components/plp/Pagination";
import { ProductCard } from "@/components/plp/ProductCard";
import { usePLPFilters } from "@/hooks/use-plp-filters";
import type { PaginatedProductsResult } from "@/types/store";

interface PLPClientProps {
  result: PaginatedProductsResult;
}

export function PLPClient({ result }: PLPClientProps) {
  const {
    filters,
    hasActiveFilters,
    applyDraftFilters,
    resetAllFilters,
    setSort,
    setPage,
    removeCategory,
    removeBrand,
    removeAttrValue,
    clearSearchQuery,
  } = usePLPFilters();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-7 lg:flex-row">
        {/* Left Accordion Filter Sidebar */}
        <FilterSidebar onApply={applyDraftFilters} onReset={resetAllFilters} />

        {/* Right Product Listing Area */}
        <div className="min-w-0 flex-1">
          <PLPToolbar
            filters={filters}
            total={result.total}
            currentPage={result.currentPage}
            hasActiveFilters={hasActiveFilters}
            onSortChange={setSort}
            onRemoveCategory={removeCategory}
            onRemoveBrand={removeBrand}
            onRemoveAttrValue={removeAttrValue}
            onClearSearch={clearSearchQuery}
            onResetAll={resetAllFilters}
          />

          {result.items.length > 0 ? (
            <>
              <div className="grid grid-cols-1 gap-4 min-[500px]:grid-cols-2 md:grid-cols-3 xl:gap-5">
                {result.items.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    priority={index < 3}
                  />
                ))}
              </div>

              <Pagination
                currentPage={result.currentPage}
                totalPages={result.totalPages}
                onPageChange={setPage}
              />
            </>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-pink-border/80 bg-white px-6 py-16 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-pink-soft text-pink-primary">
                <PackageOpen className="h-8 w-8" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-foreground">
                Không tìm thấy sản phẩm phù hợp
              </h3>
              <p className="mt-1 max-w-sm text-sm text-foreground/65">
                Hãy thử bỏ bớt một vài tiêu chí lọc hoặc đặt lại bộ lọc để xem
                thêm nhiều mẫu thiết kế khác nhé.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="mt-5 cursor-pointer rounded-full bg-pink-primary px-6 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-pink-primary-hover"
              >
                Đặt lại bộ lọc
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

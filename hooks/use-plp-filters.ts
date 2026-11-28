"use client";

import { useCallback, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  parsePLPSearchParams,
  serializePLPParams,
} from "@/lib/plp-query";
import { usePLPStore } from "@/stores/use-plp-store";
import type { PLPFilterState, SortOption } from "@/types/store";

export function usePLPFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const syncDraftFromActive = usePLPStore((s) => s.syncDraftFromActive);
  const clearDraft = usePLPStore((s) => s.clearDraft);
  const setMobileFilterOpen = usePLPStore((s) => s.setMobileFilterOpen);

  const searchKey = searchParams.toString();

  const filters: PLPFilterState = useMemo(
    () => parsePLPSearchParams(new URLSearchParams(searchKey)),
    [searchKey]
  );

  // Keep sidebar draft synced whenever URL changes (mega-menu, home links, back/forward, chip removal)
  useEffect(() => {
    syncDraftFromActive({
      categories: filters.categories,
      brands: filters.brands,
      attrs: filters.attrs,
    });
  }, [filters.categories, filters.brands, filters.attrs, syncDraftFromActive]);

  const navigateWithState = useCallback(
    (next: PLPFilterState) => {
      const qs = serializePLPParams(next);
      router.push(qs ? `/all-categories?${qs}` : "/all-categories", {
        scroll: false,
      });
    },
    [router]
  );

  const applyDraftFilters = useCallback(() => {
    const { draftCategories, draftBrands, draftAttrs } = usePLPStore.getState();
    navigateWithState({
      ...filters,
      categories: draftCategories,
      brands: draftBrands,
      attrs: draftAttrs,
      page: 1,
    });
    setMobileFilterOpen(false);
  }, [filters, navigateWithState, setMobileFilterOpen]);

  const resetAllFilters = useCallback(() => {
    clearDraft();
    navigateWithState({
      categories: [],
      brands: [],
      attrs: {},
      sort: filters.sort,
      page: 1,
      q: "",
    });
    setMobileFilterOpen(false);
  }, [clearDraft, filters.sort, navigateWithState, setMobileFilterOpen]);

  const setSort = useCallback(
    (sort: SortOption) => {
      navigateWithState({
        ...filters,
        sort,
        page: 1,
      });
    },
    [filters, navigateWithState]
  );

  const setPage = useCallback(
    (page: number) => {
      navigateWithState({
        ...filters,
        page,
      });
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    },
    [filters, navigateWithState]
  );

  const removeCategory = useCallback(
    (id: number) => {
      navigateWithState({
        ...filters,
        categories: filters.categories.filter((c) => c !== id),
        page: 1,
      });
    },
    [filters, navigateWithState]
  );

  const removeBrand = useCallback(
    (id: number) => {
      navigateWithState({
        ...filters,
        brands: filters.brands.filter((b) => b !== id),
        page: 1,
      });
    },
    [filters, navigateWithState]
  );

  const removeAttrValue = useCallback(
    (groupId: number, valueId: number) => {
      const nextAttrs = { ...filters.attrs };
      const remaining = (nextAttrs[groupId] ?? []).filter((v) => v !== valueId);
      if (remaining.length === 0) {
        delete nextAttrs[groupId];
      } else {
        nextAttrs[groupId] = remaining;
      }
      navigateWithState({
        ...filters,
        attrs: nextAttrs,
        page: 1,
      });
    },
    [filters, navigateWithState]
  );

  const clearSearchQuery = useCallback(() => {
    navigateWithState({
      ...filters,
      q: "",
      page: 1,
    });
  }, [filters, navigateWithState]);

  const hasActiveFilters =
    filters.categories.length > 0 ||
    filters.brands.length > 0 ||
    Object.keys(filters.attrs).length > 0 ||
    filters.q.length > 0;

  return {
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
  };
}

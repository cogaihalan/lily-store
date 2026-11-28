"use client";

import { create } from "zustand";
import { categoryById } from "@/lib/data";

interface PLPStoreState {
  draftCategories: number[];
  draftBrands: number[];
  draftAttrs: Record<number, number[]>;
  expandedCategoryIds: number[];
  expandedSections: string[];
  mobileFilterOpen: boolean;

  syncDraftFromActive: (active: {
    categories: number[];
    brands: number[];
    attrs: Record<number, number[]>;
  }) => void;
  toggleDraftCategory: (id: number) => void;
  toggleDraftBrand: (id: number) => void;
  toggleDraftAttr: (groupId: number, valueId: number) => void;
  clearDraft: () => void;

  toggleCategoryExpand: (id: number) => void;
  toggleSectionExpand: (sectionKey: string) => void;
  setMobileFilterOpen: (open: boolean) => void;
}

export const usePLPStore = create<PLPStoreState>((set) => ({
  draftCategories: [],
  draftBrands: [],
  draftAttrs: {},
  expandedCategoryIds: [],
  expandedSections: ["categories"],
  mobileFilterOpen: false,

  syncDraftFromActive: (active) =>
    set((state) => {
      // Auto-open accordions that contain active filters (never collapse
      // anything the user has opened manually).
      const nextSections = new Set(state.expandedSections);
      if (active.brands.length > 0) nextSections.add("brands");
      for (const [groupId, valueIds] of Object.entries(active.attrs)) {
        if (valueIds.length > 0) nextSections.add(`attr-${groupId}`);
      }

      // Expand each active category (to reveal its children, if any) and
      // every ancestor so the active node is visible.
      const nextCategoryIds = new Set(state.expandedCategoryIds);
      for (const id of active.categories) {
        nextCategoryIds.add(id);
        let parentId = categoryById.get(id)?.parentId;
        const visited = new Set<number>();
        while (parentId && !visited.has(parentId)) {
          visited.add(parentId);
          nextCategoryIds.add(parentId);
          parentId = categoryById.get(parentId)?.parentId;
        }
      }

      return {
        draftCategories: [...active.categories],
        draftBrands: [...active.brands],
        draftAttrs: Object.fromEntries(
          Object.entries(active.attrs).map(([k, v]) => [Number(k), [...v]]),
        ),
        expandedSections: [...nextSections],
        expandedCategoryIds: [...nextCategoryIds],
      };
    }),

  toggleDraftCategory: (id) =>
    set((state) => {
      const exists = state.draftCategories.includes(id);
      return {
        draftCategories: exists
          ? state.draftCategories.filter((c) => c !== id)
          : [...state.draftCategories, id],
      };
    }),

  toggleDraftBrand: (id) =>
    set((state) => {
      const exists = state.draftBrands.includes(id);
      return {
        draftBrands: exists
          ? state.draftBrands.filter((b) => b !== id)
          : [...state.draftBrands, id],
      };
    }),

  toggleDraftAttr: (groupId, valueId) =>
    set((state) => {
      const current = state.draftAttrs[groupId] ?? [];
      const exists = current.includes(valueId);
      const nextValues = exists
        ? current.filter((v) => v !== valueId)
        : [...current, valueId];

      const nextAttrs = { ...state.draftAttrs };
      if (nextValues.length === 0) {
        delete nextAttrs[groupId];
      } else {
        nextAttrs[groupId] = nextValues;
      }

      return { draftAttrs: nextAttrs };
    }),

  clearDraft: () =>
    set({
      draftCategories: [],
      draftBrands: [],
      draftAttrs: {},
    }),

  toggleCategoryExpand: (id) =>
    set((state) => ({
      expandedCategoryIds: state.expandedCategoryIds.includes(id)
        ? state.expandedCategoryIds.filter((c) => c !== id)
        : [...state.expandedCategoryIds, id],
    })),

  toggleSectionExpand: (sectionKey) =>
    set((state) => ({
      expandedSections: state.expandedSections.includes(sectionKey)
        ? state.expandedSections.filter((k) => k !== sectionKey)
        : [...state.expandedSections, sectionKey],
    })),

  setMobileFilterOpen: (open) => set({ mobileFilterOpen: open }),
}));

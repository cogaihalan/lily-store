"use client";

import { useMemo, useState } from "react";
import { Minus, Plus, Search, X } from "lucide-react";
import { CategoryAccordion } from "@/components/plp/CategoryAccordion";
import {
  categoryTree,
  filterBrands,
  getAttributeValueLabel,
  sidebarAttributeGroups,
} from "@/lib/data";
import { usePLPStore } from "@/stores/use-plp-store";

interface FilterSidebarProps {
  onApply: () => void;
  onReset: () => void;
}

function SidebarContent({ onApply, onReset }: FilterSidebarProps) {
  const draftBrands = usePLPStore((s) => s.draftBrands);
  const draftAttrs = usePLPStore((s) => s.draftAttrs);
  const expandedSections = usePLPStore((s) => s.expandedSections);
  const toggleDraftBrand = usePLPStore((s) => s.toggleDraftBrand);
  const toggleDraftAttr = usePLPStore((s) => s.toggleDraftAttr);
  const toggleSectionExpand = usePLPStore((s) => s.toggleSectionExpand);

  const [brandKeyword, setBrandKeyword] = useState("");

  const visibleBrands = useMemo(() => {
    const q = brandKeyword.trim().toLowerCase();
    if (!q) return filterBrands;
    return filterBrands.filter((b) => b.name.toLowerCase().includes(q));
  }, [brandKeyword]);

  const isBrandsOpen = expandedSections.includes("brands");

  return (
    <div className="flex flex-col">
      {/* Title + Apply / Reset buttons matching Screenshot 2 */}
      <h2 className="font-display text-2xl font-bold text-pink-heading">
        Bộ Lọc Sản Phẩm
      </h2>

      <div className="mt-3.5 flex items-center gap-2 border-b border-pink-border pb-4">
        <button
          type="button"
          onClick={onApply}
          className="flex-1 cursor-pointer rounded-xl bg-pink-primary px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-pink-primary-hover"
        >
          Áp dụng
        </button>
        <button
          type="button"
          onClick={onReset}
          className="flex-1 cursor-pointer rounded-xl border border-pink-border bg-white px-4 py-2 text-xs font-bold text-pink-text transition-colors hover:border-pink-primary hover:text-pink-primary"
        >
          Bỏ chọn
        </button>
      </div>

      {/* Category Hierarchy Accordion (menu-filter.json -> categories) */}
      <CategoryAccordion nodes={categoryTree} />

      {/* Brands Accordion (menu-filter.json -> brands) */}
      <div className="border-b border-pink-border/80 py-3">
        <button
          type="button"
          onClick={() => toggleSectionExpand("brands")}
          aria-expanded={isBrandsOpen}
          className="flex w-full cursor-pointer items-center justify-between text-left"
        >
          <span className="font-display text-sm font-bold text-pink-text">
            Thương hiệu
            {draftBrands.length > 0 && (
              <span className="ml-1.5 rounded-full bg-pink-primary px-1.5 py-0.5 text-[10px] text-white">
                {draftBrands.length}
              </span>
            )}
          </span>
          <span className="flex h-6 w-6 items-center justify-center rounded-md text-pink-primary transition-colors hover:bg-pink-soft">
            {isBrandsOpen ? (
              <Minus className="h-4 w-4" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
          </span>
        </button>

        <div
          aria-hidden={!isBrandsOpen}
          className={`grid transition-[grid-template-rows,opacity] duration-250 ease-out ${
            isBrandsOpen
              ? "grid-rows-[1fr] opacity-100"
              : "pointer-events-none grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="overflow-hidden">
            <div className="mt-2.5 space-y-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-pink-text/50" />
                <input
                  type="text"
                  value={brandKeyword}
                  onChange={(e) => setBrandKeyword(e.target.value)}
                  placeholder="Tìm thương hiệu..."
                  tabIndex={isBrandsOpen ? 0 : -1}
                  className="w-full rounded-lg border border-pink-border bg-white py-1.5 pr-2.5 pl-8 text-xs placeholder:text-pink-text/45 focus:border-pink-primary focus:outline-none"
                />
              </div>
              <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
                {visibleBrands.map((brand) => {
                  const checked = draftBrands.includes(brand.id);
                  return (
                    <label
                      key={brand.id}
                      className="flex cursor-pointer items-center gap-2 text-xs text-foreground/85 hover:text-pink-primary"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleDraftBrand(brand.id)}
                        tabIndex={isBrandsOpen ? 0 : -1}
                        className="h-3.5 w-3.5 shrink-0 cursor-pointer rounded border-pink-border accent-pink-primary"
                      />
                      <span
                        className={`truncate ${
                          checked ? "font-semibold text-pink-primary" : ""
                        }`}
                      >
                        {brand.name}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Attribute Accordions (Dịp, Phong Cách, Màu sắc, Size Trang Phục) */}
      {sidebarAttributeGroups.map((group) => {
        const key = `attr-${group.id}`;
        const isOpen = expandedSections.includes(key);
        const selectedVals = draftAttrs[group.id] ?? [];
        const isColorGroup = group.valueType === "VALUE_TYPE_COLOR";

        return (
          <div key={group.id} className="border-b border-pink-border/80 py-3">
            <button
              type="button"
              onClick={() => toggleSectionExpand(key)}
              aria-expanded={isOpen}
              className="flex w-full cursor-pointer items-center justify-between text-left"
            >
              <span className="font-display text-sm font-bold text-pink-text">
                {group.name === "Color" ? "Màu sắc" : group.name}
                {selectedVals.length > 0 && (
                  <span className="ml-1.5 rounded-full bg-pink-primary px-1.5 py-0.5 text-[10px] text-white">
                    {selectedVals.length}
                  </span>
                )}
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-md text-pink-primary transition-colors hover:bg-pink-soft">
                {isOpen ? (
                  <Minus className="h-4 w-4" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
              </span>
            </button>

            <div
              aria-hidden={!isOpen}
              className={`grid transition-[grid-template-rows,opacity] duration-250 ease-out ${
                isOpen
                  ? "grid-rows-[1fr] opacity-100"
                  : "pointer-events-none grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="overflow-hidden">
                <div
                  className={`mt-2.5 max-h-52 overflow-y-auto pr-1 ${
                    isColorGroup ? "grid grid-cols-2 gap-1.5" : "space-y-1.5"
                  }`}
                >
                  {(group.values ?? [])
                    .filter((v) => getAttributeValueLabel(v).length > 0)
                    .map((val) => {
                      const checked = selectedVals.includes(val.id);
                      const label = getAttributeValueLabel(val);
                      const isHexColor = /^#[0-9a-fA-F]{3,6}$/.test(val.value);

                      return (
                        <label
                          key={val.id}
                          className="flex cursor-pointer items-center gap-2 text-xs text-foreground/85 hover:text-pink-primary"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleDraftAttr(group.id, val.id)}
                            tabIndex={isOpen ? 0 : -1}
                            className="h-3.5 w-3.5 shrink-0 cursor-pointer rounded border-pink-border accent-pink-primary"
                          />
                          {isColorGroup && isHexColor && (
                            <span
                              className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/15"
                              style={{ backgroundColor: val.value }}
                            />
                          )}
                          <span
                            className={`truncate ${
                              checked ? "font-semibold text-pink-primary" : ""
                            }`}
                          >
                            {label}
                          </span>
                        </label>
                      );
                    })}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function FilterSidebar({ onApply, onReset }: FilterSidebarProps) {
  const mobileFilterOpen = usePLPStore((s) => s.mobileFilterOpen);
  const setMobileFilterOpen = usePLPStore((s) => s.setMobileFilterOpen);

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block xl:w-72">
        <div className="sticky top-32 max-h-[calc(100vh-9rem)] overflow-y-auto rounded-2xl border border-pink-border/80 bg-pink-surface/70 p-5 shadow-2xs">
          <SidebarContent onApply={onApply} onReset={onReset} />
        </div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      <div
        onClick={() => setMobileFilterOpen(false)}
        aria-hidden="true"
        className={`fixed inset-0 z-50 bg-black/35 transition-opacity duration-300 ease-out lg:hidden ${
          mobileFilterOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-hidden={!mobileFilterOpen}
        aria-label="Bộ lọc sản phẩm"
        className={`fixed inset-y-0 left-0 z-50 h-full w-80 max-w-[85vw] transform-gpu overflow-y-auto overscroll-contain bg-white p-5 shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] will-change-transform lg:hidden ${
          mobileFilterOpen
            ? "pointer-events-auto translate-x-0"
            : "pointer-events-none -translate-x-full"
        }`}
      >
        <button
          type="button"
          onClick={() => setMobileFilterOpen(false)}
          className="absolute top-4 right-4 rounded-full p-1.5 text-pink-text hover:bg-pink-soft"
          aria-label="Đóng bộ lọc"
        >
          <X className="h-5 w-5" />
        </button>
        <SidebarContent onApply={onApply} onReset={onReset} />
      </aside>
    </>
  );
}

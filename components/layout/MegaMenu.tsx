"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronRight,
  Menu,
  Search,
  Sparkles,
} from "lucide-react";
import { buildCategoryTree } from "@/lib/category-tree";
import { megaMenuData } from "@/lib/data";
import { useUIStore } from "@/stores/use-ui-store";
import type { BrandItem, CategoryTreeNode } from "@/types/store";

type OpenMenu = "categories" | "brands" | null;

export function MegaMenu() {
  const openLiquidationModal = useUIStore((s) => s.openLiquidationModal);
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const navRef = useRef<HTMLElement>(null);
  // Last pointer type that interacted with the nav ("mouse" | "touch" | "pen")
  const pointerTypeRef = useRef<string>("mouse");

  const categorySection = megaMenuData[0];
  const brandSection = megaMenuData[1];

  const categoryTree = useMemo(
    () => buildCategoryTree(categorySection?.categoryItems ?? []),
    [categorySection],
  );

  const brands = useMemo<BrandItem[]>(() => {
    const raw = brandSection?.brandItems ?? [];
    return [...raw]
      .map((b) => ({ ...b, name: b.name.trim() }))
      .sort((a, b) => a.name.localeCompare(b.name, "vi"));
  }, [brandSection]);

  // Hover cascading levels for Categories
  const [hoveredL0, setHoveredL0] = useState<CategoryTreeNode | null>(null);
  const [hoveredL1, setHoveredL1] = useState<CategoryTreeNode | null>(null);
  const [hoveredL2, setHoveredL2] = useState<CategoryTreeNode | null>(null);

  // Filter for Brands mega dropdown
  const [brandSearch, setBrandSearch] = useState("");
  const [selectedLetter, setSelectedLetter] = useState<string>("ALL");

  const letters = useMemo(() => {
    const set = new Set<string>();
    for (const b of brands) {
      const first = b.name.charAt(0).toUpperCase();
      set.add(/[A-Z]/.test(first) ? first : "#");
    }
    return ["ALL", ...Array.from(set).sort()];
  }, [brands]);

  const filteredBrands = useMemo(() => {
    const q = brandSearch.trim().toLowerCase();
    return brands.filter((b) => {
      if (q && !b.name.toLowerCase().includes(q)) return false;
      if (selectedLetter !== "ALL") {
        const first = b.name.charAt(0).toUpperCase();
        const bucket = /[A-Z]/.test(first) ? first : "#";
        if (bucket !== selectedLetter) return false;
      }
      return true;
    });
  }, [brands, brandSearch, selectedLetter]);

  const activeL0 = hoveredL0 ?? categoryTree[0] ?? null;
  const activeL1 =
    hoveredL1 && activeL0?.children.some((c) => c.id === hoveredL1.id)
      ? hoveredL1
      : (activeL0?.children[0] ?? null);
  const activeL2 =
    hoveredL2 && activeL1?.children.some((c) => c.id === hoveredL2.id)
      ? hoveredL2
      : null;

  const closeAll = () => {
    setOpenMenu(null);
  };

  const isTouch = () => pointerTypeRef.current === "touch";

  const openCategories = () => {
    setOpenMenu("categories");
    if (!hoveredL0 && categoryTree[0]) {
      setHoveredL0(categoryTree[0]);
      setHoveredL1(categoryTree[0].children[0] ?? null);
      setHoveredL2(null);
    }
  };

  const selectL0 = (root: CategoryTreeNode) => {
    setHoveredL0(root);
    setHoveredL1(root.children[0] ?? null);
    setHoveredL2(null);
  };

  const selectL1 = (child: CategoryTreeNode) => {
    setHoveredL1(child);
    setHoveredL2(null);
  };

  // Touch has no hover: the first tap on a trigger / item with children only
  // reveals its submenu, a second tap follows the link.
  const handleTriggerClick = (
    e: React.MouseEvent,
    menu: Exclude<OpenMenu, null>,
  ) => {
    if (isTouch() && openMenu !== menu) {
      e.preventDefault();
      if (menu === "categories") openCategories();
      else setOpenMenu("brands");
      return;
    }
    closeAll();
  };

  const handleItemClick = (
    e: React.MouseEvent,
    node: CategoryTreeNode,
    isActive: boolean,
    reveal: () => void,
  ) => {
    if (isTouch() && node.children.length > 0 && !isActive) {
      e.preventDefault();
      reveal();
      return;
    }
    closeAll();
  };

  // Close when tapping / clicking outside the nav (needed for touch)
  useEffect(() => {
    if (!openMenu) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!navRef.current?.contains(e.target as Node)) setOpenMenu(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [openMenu]);

  return (
    <nav
      ref={navRef}
      className="relative flex flex-wrap items-center gap-1 lg:gap-4"
      onPointerDownCapture={(e) => {
        pointerTypeRef.current = e.pointerType;
      }}
      onPointerLeave={(e) => {
        // Touch pointers "leave" right after release; only mouse should close on leave
        if (e.pointerType === "mouse") closeAll();
      }}
      aria-label="Điều hướng chính"
    >
      {/* 1. Danh mục sản phẩm */}
      <div
        className="relative"
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") openCategories();
        }}
      >
        <Link
          href="/all-categories"
          onClick={(e) => handleTriggerClick(e, "categories")}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
            openMenu === "categories"
              ? "bg-white/70 text-pink-primary"
              : "text-pink-text hover:bg-white/50 hover:text-pink-primary"
          }`}
        >
          <Menu className="h-4 w-4" />
          <span>Danh mục sản phẩm</span>
          <ChevronDown
            className={`h-3.5 w-3.5 opacity-75 transition-transform duration-300 ${
              openMenu === "categories" ? "rotate-180" : ""
            }`}
          />
        </Link>

        <div
          aria-hidden={openMenu !== "categories"}
          className={`absolute top-full left-0 z-50 pt-2 transition-[opacity,transform] ease-out ${
            openMenu === "categories"
              ? "pointer-events-auto translate-y-0 opacity-100 delay-100 duration-300"
              : "pointer-events-none -translate-y-1.5 opacity-0 delay-0 duration-200"
          }`}
        >
          <div className="flex min-h-85 w-max max-w-[92vw] overflow-hidden rounded-2xl border border-pink-border bg-white shadow-xl">
              {/* Column 0: Root Categories */}
              <div className="w-48 shrink-0 border-r border-pink-border/70 bg-pink-surface/70 py-2">
                <div className="px-3.5 py-1.5 text-[11px] font-bold tracking-wider text-pink-text/70 uppercase">
                  Nhóm chính
                </div>
                {categoryTree.map((root) => {
                  const isActive = activeL0?.id === root.id;
                  return (
                    <Link
                      key={root.id}
                      href={
                        root.link ?? `/all-categories?categories=${root.id}`
                      }
                      onPointerEnter={(e) => {
                        if (e.pointerType === "mouse") selectL0(root);
                      }}
                      onClick={(e) =>
                        handleItemClick(e, root, isActive, () => selectL0(root))
                      }
                      className={`flex items-center justify-between px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                        isActive
                          ? "bg-white text-pink-primary"
                          : "text-foreground/85 hover:bg-white/70 hover:text-pink-primary"
                      }`}
                    >
                      <span>{root.name}</span>
                      {root.children.length > 0 && (
                        <ChevronRight className="h-4 w-4 opacity-70" />
                      )}
                    </Link>
                  );
                })}
                <div className="mt-2 border-t border-pink-border/60 px-3.5 pt-2">
                  <Link
                    href="/all-categories"
                    onClick={closeAll}
                    className="block rounded-lg bg-pink-soft px-3 py-2 text-center text-xs font-semibold text-pink-primary transition-colors hover:bg-pink-primary hover:text-white"
                  >
                    Xem tất cả sản phẩm
                  </Link>
                </div>
              </div>

              {/* Column 1: Level 1 Children (only rendered when L0 has children) */}
              {activeL0 && activeL0.children.length > 0 && (
                <div
                  className={`w-56 shrink-0 py-2 ${
                    activeL1 && activeL1.children.length > 0
                      ? "border-r border-pink-border/70"
                      : ""
                  }`}
                >
                  <div className="px-3.5 py-1.5 text-[11px] font-bold tracking-wider text-pink-text/70 uppercase">
                    {activeL0.name}
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {activeL0.children.map((child) => {
                      const isActive = activeL1?.id === child.id;
                      return (
                        <Link
                          key={child.id}
                          href={
                            child.link ??
                            `/all-categories?categories=${child.id}`
                          }
                          onPointerEnter={(e) => {
                            if (e.pointerType === "mouse") selectL1(child);
                          }}
                          onClick={(e) =>
                            handleItemClick(e, child, isActive, () =>
                              selectL1(child),
                            )
                          }
                          className={`flex items-center justify-between px-3.5 py-2 text-sm transition-colors ${
                            isActive
                              ? "bg-pink-surface font-semibold text-pink-primary"
                              : "text-foreground/85 hover:bg-pink-surface/60 hover:text-pink-primary"
                          }`}
                        >
                          <span className="truncate">{child.name}</span>
                          {child.children.length > 0 && (
                            <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Column 2: Level 2 Children (only rendered when L1 has children) */}
              {activeL1 && activeL1.children.length > 0 && (
                <div
                  className={`w-56 shrink-0 px-3 py-2 ${
                    activeL2 && activeL2.children.length > 0
                      ? "border-r border-pink-border/70"
                      : ""
                  }`}
                >
                  <div className="px-1.5 py-1.5 text-[11px] font-bold tracking-wider text-pink-text/70 uppercase">
                    {activeL1.name}
                  </div>
                  <div className="grid max-h-80 grid-cols-1 gap-0.5 overflow-y-auto">
                    {activeL1.children.map((sub) => {
                      const isActive = activeL2?.id === sub.id;
                      return (
                        <Link
                          key={sub.id}
                          href={
                            sub.link ?? `/all-categories?categories=${sub.id}`
                          }
                          onPointerEnter={(e) => {
                            if (e.pointerType === "mouse") setHoveredL2(sub);
                          }}
                          onClick={(e) =>
                            handleItemClick(e, sub, isActive, () =>
                              setHoveredL2(sub),
                            )
                          }
                          className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-sm transition-colors ${
                            isActive
                              ? "bg-pink-surface font-semibold text-pink-primary"
                              : "text-foreground/80 hover:bg-pink-surface/60 hover:text-pink-primary"
                          }`}
                        >
                          <span className="truncate">{sub.name}</span>
                          {sub.children.length > 0 && (
                            <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Column 3: Level 3 Children (only rendered when L2 has children) */}
              {activeL2 && activeL2.children.length > 0 && (
                <div className="w-52 shrink-0 px-3 py-2">
                  <div className="px-1.5 py-1.5 text-[11px] font-bold tracking-wider text-pink-text/70 uppercase">
                    {activeL2.name}
                  </div>
                  <div className="flex max-h-80 flex-col gap-0.5 overflow-y-auto">
                    {activeL2.children.map((leaf) => (
                      <Link
                        key={leaf.id}
                        href={
                          leaf.link ?? `/all-categories?categories=${leaf.id}`
                        }
                        onClick={closeAll}
                        className="rounded-lg px-2.5 py-2 text-sm text-foreground/80 transition-colors hover:bg-pink-surface hover:text-pink-primary"
                      >
                        {leaf.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
      </div>

      {/* 2. Thương hiệu */}
      <div
        className="relative"
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") setOpenMenu("brands");
        }}
      >
        <Link
          href="/all-categories"
          onClick={(e) => handleTriggerClick(e, "brands")}
          className={`flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
            openMenu === "brands"
              ? "bg-white/70 text-pink-primary"
              : "text-pink-text hover:bg-white/50 hover:text-pink-primary"
          }`}
        >
          <span>Thương hiệu</span>
          <ChevronDown
            className={`h-3.5 w-3.5 opacity-75 transition-transform duration-300 ${
              openMenu === "brands" ? "rotate-180" : ""
            }`}
          />
        </Link>

        <div
          aria-hidden={openMenu !== "brands"}
          className={`absolute top-full left-0 z-50 pt-2 transition-[opacity,transform] ease-out ${
            openMenu === "brands"
              ? "pointer-events-auto translate-y-0 opacity-100 delay-100 duration-300"
              : "pointer-events-none -translate-y-1.5 opacity-0 delay-0 duration-200"
          }`}
        >
          <div className="w-170 max-w-[92vw] rounded-2xl border border-pink-border bg-white p-4 shadow-xl">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold tracking-wider text-pink-text uppercase">
                  Thương hiệu đối tác ({brands.length})
                </span>
                <div className="relative w-56">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-pink-text/60" />
                  <input
                    type="text"
                    value={brandSearch}
                    onChange={(e) => setBrandSearch(e.target.value)}
                    placeholder="Tìm nhanh thương hiệu..."
                    className="w-full rounded-lg border border-pink-border bg-pink-surface/50 py-1.5 pr-3 pl-8 text-xs text-foreground placeholder:text-pink-text/50 focus:border-pink-primary focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Alphabetical filter */}
              <div className="mb-3 flex flex-wrap gap-1 border-b border-pink-border/60 pb-2.5">
                {letters.map((letter) => (
                  <button
                    key={letter}
                    type="button"
                    onClick={() => setSelectedLetter(letter)}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                      selectedLetter === letter
                        ? "bg-pink-primary text-white"
                        : "text-pink-text hover:bg-pink-soft"
                    }`}
                  >
                    {letter === "ALL" ? "Tất cả" : letter}
                  </button>
                ))}
              </div>

              <div className="grid max-h-65 grid-cols-2 gap-1 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4">
                {filteredBrands.map((brand) => (
                  <Link
                    key={brand.id}
                    href={brand.link ?? `/all-categories?brands=${brand.id}`}
                    onClick={closeAll}
                    className="truncate rounded-lg px-2.5 py-1.5 text-xs font-medium text-foreground/85 transition-colors hover:bg-pink-surface hover:text-pink-primary"
                    title={brand.name}
                  >
                    {brand.name}
                  </Link>
                ))}
                {filteredBrands.length === 0 && (
                  <p className="col-span-full py-6 text-center text-xs text-pink-text/70">
                    Không tìm thấy thương hiệu phù hợp.
                  </p>
                )}
              </div>
            </div>
          </div>
      </div>

      {/* 3. Thanh lý */}
      <button
        type="button"
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") closeAll();
        }}
        onClick={() => {
          closeAll();
          openLiquidationModal();
        }}
        className="flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-pink-text transition-colors hover:bg-white/60 hover:text-pink-primary"
      >
        <Sparkles className="h-3.5 w-3.5 text-pink-primary" />
        <span>Thanh lý</span>
      </button>
    </nav>
  );
}

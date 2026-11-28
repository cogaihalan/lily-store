"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronRight,
  Menu,
  Search,
  Shirt,
  Sparkles,
  X,
} from "lucide-react";
import { buildCategoryTree } from "@/lib/category-tree";
import { megaMenuData } from "@/lib/data";
import { useUIStore } from "@/stores/use-ui-store";
import type { BrandItem, CategoryTreeNode } from "@/types/store";

interface MobileNavDrawerProps {
  open: boolean;
  onClose: () => void;
}

function CategoryNode({
  node,
  depth,
  onNavigate,
}: {
  node: CategoryTreeNode;
  depth: number;
  onNavigate: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const hasChildren = node.children.length > 0;

  return (
    <div>
      <div className="flex items-stretch">
        <Link
          href={node.link ?? `/all-categories?categories=${node.id}`}
          onClick={onNavigate}
          className={`flex min-h-11 flex-1 items-center py-2 pr-2 text-sm transition-colors hover:text-pink-primary ${
            depth === 0 ? "font-semibold text-pink-text" : "text-foreground/85"
          }`}
        >
          {node.name}
        </Link>
        {hasChildren && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            aria-label={
              expanded ? `Thu gọn ${node.name}` : `Mở rộng ${node.name}`
            }
            className="flex w-11 shrink-0 cursor-pointer items-center justify-center text-pink-primary transition-colors hover:bg-pink-soft"
          >
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-200 ${
                expanded ? "rotate-180" : ""
              }`}
            />
          </button>
        )}
      </div>

      {hasChildren && expanded && (
        <div className="ml-2 border-l border-pink-border/70 pl-3">
          {node.children.map((child) => (
            <CategoryNode
              key={child.id}
              node={child}
              depth={depth + 1}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function SectionHeader({
  label,
  open,
  onToggle,
  icon,
}: {
  label: string;
  open: boolean;
  onToggle: () => void;
  icon?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      className="flex min-h-12 w-full cursor-pointer items-center justify-between text-left"
    >
      <span className="flex items-center gap-2 font-display text-sm font-bold text-pink-text">
        {icon}
        {label}
      </span>
      <ChevronRight
        className={`h-4 w-4 text-pink-primary transition-transform duration-200 ${
          open ? "rotate-90" : ""
        }`}
      />
    </button>
  );
}

export function MobileNavDrawer({ open, onClose }: MobileNavDrawerProps) {
  const openLiquidationModal = useUIStore((s) => s.openLiquidationModal);
  const [categoriesOpen, setCategoriesOpen] = useState(true);
  const [brandsOpen, setBrandsOpen] = useState(false);
  const [brandSearch, setBrandSearch] = useState("");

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

  const filteredBrands = useMemo(() => {
    const q = brandSearch.trim().toLowerCase();
    if (!q) return brands;
    return brands.filter((b) => b.name.toLowerCase().includes(q));
  }, [brands, brandSearch]);

  // Lock body scroll + close on Escape while open
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  return (
    <>
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`fixed inset-0 z-50 bg-black/35 transition-opacity duration-300 ease-out lg:hidden ${
          open
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-hidden={!open}
        aria-label="Menu điều hướng"
        className={`fixed inset-y-0 left-0 z-50 flex h-full w-80 max-w-[85vw] transform-gpu flex-col bg-white shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] will-change-transform lg:hidden ${
          open
            ? "pointer-events-auto translate-x-0"
            : "pointer-events-none -translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-pink-border px-5 py-3.5">
          <span className="flex items-center gap-2 font-display text-lg font-bold text-pink-heading">
            Menu
          </span>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-full p-1.5 text-pink-text hover:bg-pink-soft"
            aria-label="Đóng menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav
          aria-label="Điều hướng chính"
          className="flex-1 overflow-y-auto overscroll-contain px-5 pb-6"
        >
          {/* Danh mục sản phẩm */}
          <div className="border-b border-pink-border/80">
            <SectionHeader
              label="Danh mục sản phẩm"
              open={categoriesOpen}
              onToggle={() => setCategoriesOpen((v) => !v)}
            />
            {categoriesOpen && (
              <div className="pb-3">
                <Link
                  href="/all-categories"
                  onClick={onClose}
                  className="mb-1 block rounded-lg bg-pink-soft px-3 py-2 text-center text-xs font-semibold text-pink-primary transition-colors hover:bg-pink-primary hover:text-white"
                >
                  Xem tất cả sản phẩm
                </Link>
                {categoryTree.map((root) => (
                  <CategoryNode
                    key={root.id}
                    node={root}
                    depth={0}
                    onNavigate={onClose}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Thương hiệu */}
          <div className="border-b border-pink-border/80">
            <SectionHeader
              label={`Thương hiệu (${brands.length})`}
              open={brandsOpen}
              onToggle={() => setBrandsOpen((v) => !v)}
            />
            {brandsOpen && (
              <div className="space-y-2 pb-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-pink-text/50" />
                  <input
                    type="text"
                    value={brandSearch}
                    onChange={(e) => setBrandSearch(e.target.value)}
                    placeholder="Tìm thương hiệu..."
                    className="w-full rounded-lg border border-pink-border bg-white py-2 pr-2.5 pl-8 text-xs placeholder:text-pink-text/45 focus:border-pink-primary focus:outline-none"
                  />
                </div>
                <div className="max-h-72 overflow-y-auto pr-1">
                  {filteredBrands.map((brand) => (
                    <Link
                      key={brand.id}
                      href={brand.link ?? `/all-categories?brands=${brand.id}`}
                      onClick={onClose}
                      className="flex min-h-10 items-center truncate text-sm text-foreground/85 transition-colors hover:text-pink-primary"
                    >
                      {brand.name}
                    </Link>
                  ))}
                  {filteredBrands.length === 0 && (
                    <p className="py-4 text-center text-xs text-pink-text/70">
                      Không tìm thấy thương hiệu phù hợp.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Phối đồ theo dịp */}
          <Link
            href="/phoi-do"
            onClick={onClose}
            className="flex min-h-12 w-full items-center gap-2 border-b border-pink-border/80 font-display text-sm font-bold text-pink-text transition-colors hover:text-pink-primary"
          >
            <Shirt className="h-4 w-4 text-pink-primary" />
            Phối đồ theo dịp
          </Link>

          {/* Thanh lý */}
          <button
            type="button"
            onClick={() => {
              onClose();
              openLiquidationModal();
            }}
            className="flex min-h-12 w-full cursor-pointer items-center gap-2 text-left font-display text-sm font-bold text-pink-text transition-colors hover:text-pink-primary"
          >
            <Sparkles className="h-4 w-4 text-pink-primary" />
            Thanh lý
          </button>
        </nav>
      </aside>
    </>
  );
}

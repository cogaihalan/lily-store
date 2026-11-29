"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, Clock, Flame, ShoppingBag } from "lucide-react";
import { RentalStatusBadge } from "@/components/rental/RentalStatusBadge";
import { IMAGE_SIZE, formatVND, getImageUrl } from "@/lib/constants";
import { brandById } from "@/lib/data";
import { useCartStore } from "@/stores/use-cart-store";
import type { CartMode, Product } from "@/types/store";

interface ProductCardProps {
  product: Product;
  /** Eagerly load above-the-fold cards for better LCP; lazy-load the rest. */
  priority?: boolean;
}

export function ProductCard({ product, priority = false }: ProductCardProps) {
  const addItem = useCartStore((s) => s.addItem);
  const [mode, setMode] = useState<CartMode>("rent");
  const [justAdded, setJustAdded] = useState(false);
  const [primaryLoaded, setPrimaryLoaded] = useState(false);
  const [shouldLoadSecondary, setShouldLoadSecondary] = useState(false);
  const [secondaryLoaded, setSecondaryLoaded] = useState(false);

  const primaryImg = getImageUrl(product.primaryImageUrl, IMAGE_SIZE.card);
  const secondaryRaw = product.imageUrls?.find(
    (url) => url && url !== product.primaryImageUrl,
  );
  const secondaryImg = secondaryRaw
    ? getImageUrl(secondaryRaw, IMAGE_SIZE.card)
    : null;

  const brand = product.brandId ? brandById.get(product.brandId) : undefined;
  const purchasePrice = product.salePrice ?? product.originalPrice;
  const hasRentalDiscount =
    typeof product.originalRentalPrice === "number" &&
    product.originalRentalPrice > product.rentalPrice;
  const discountPercent = hasRentalDiscount
    ? Math.round(
        ((product.originalRentalPrice! - product.rentalPrice) /
          product.originalRentalPrice!) *
          100,
      )
    : 0;

  // Coming-soon products are not in stock yet, so they can't be rented.
  const isComing = Boolean(product.isComing);
  const rentDisabled = mode === "rent" && isComing;

  const handleAddToCart = () => {
    if (rentDisabled) return;
    addItem(product, mode);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <article
      onPointerEnter={(e) => {
        if (secondaryImg && e.pointerType !== "touch") {
          setShouldLoadSecondary(true);
        }
      }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-pink-border/80 bg-white shadow-2xs transition-all duration-300 hover:border-pink-primary/70 hover:shadow-lg"
    >
      <Link
        href={`/products/${product.id}`}
        className="relative block aspect-3/4 w-full overflow-hidden bg-pink-surface"
      >
        {/* Subtle shimmer while primary image is loading */}
        {!primaryLoaded && (
          <div
            aria-hidden="true"
            className="absolute inset-0 animate-pulse bg-linear-to-br from-pink-surface via-pink-soft/60 to-pink-surface"
          />
        )}

        <Image
          src={primaryImg}
          alt={product.name}
          fill
          priority={priority}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          quality={75}
          sizes="(max-width: 499px) 94vw, (max-width: 767px) 47vw, (max-width: 1023px) 31vw, 310px"
          onLoad={() => setPrimaryLoaded(true)}
          className={`object-cover object-top transition-all duration-500 ${
            primaryLoaded ? "opacity-100" : "opacity-0"
          } ${
            secondaryImg && secondaryLoaded
              ? "group-hover:scale-105 group-hover:opacity-0"
              : "group-hover:scale-105"
          }`}
        />

        {/* Mount secondary hover image only after pointer hover (saves 50% initial requests) */}
        {secondaryImg && shouldLoadSecondary && (
          <Image
            src={secondaryImg}
            alt={`${product.name} - ảnh 2`}
            fill
            loading="lazy"
            decoding="async"
            quality={75}
            sizes="(max-width: 499px) 94vw, (max-width: 767px) 47vw, (max-width: 1023px) 31vw, 310px"
            onLoad={() => setSecondaryLoaded(true)}
            className={`object-cover object-top opacity-0 transition-all duration-500 group-hover:scale-105 ${
              secondaryLoaded ? "group-hover:opacity-100" : ""
            }`}
          />
        )}

        {/* Badges */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 flex flex-col gap-1.5">
          {product.isHot && (
            <span className="inline-flex items-center gap-1 rounded-full bg-pink-primary/95 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-white shadow-xs">
              <Flame className="h-3 w-3" />
              HOT
            </span>
          )}
          {isComing && (
            <span className="inline-flex w-fit items-center gap-1 rounded-full bg-violet-600 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-white shadow-xs">
              <Clock className="h-3 w-3" />
              SẮP VỀ
            </span>
          )}
          {hasRentalDiscount && discountPercent > 0 && (
            <span className="inline-flex w-fit items-center rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
              -{discountPercent}%
            </span>
          )}
        </div>

        {/* Multi-image indicator dot */}
        {secondaryImg && (
          <div className="pointer-events-none absolute right-2.5 bottom-2.5 flex items-center gap-1 rounded-full bg-black/40 px-2 py-1 backdrop-blur-xs">
            <span className="h-1.5 w-1.5 rounded-full bg-white transition-opacity group-hover:opacity-45" />
            <span className="h-1.5 w-1.5 rounded-full bg-white opacity-45 transition-opacity group-hover:opacity-100" />
          </div>
        )}
      </Link>

      {/* Product Info */}
      <div className="flex flex-1 flex-col p-3.5">
        <div className="mb-1 flex items-center justify-between gap-2 text-[11px] font-semibold text-pink-text/75">
          {brand ? (
            <Link
              href={`/all-categories?brands=${brand.id}`}
              className="truncate uppercase transition-colors hover:text-pink-primary"
            >
              {brand.name}
            </Link>
          ) : (
            <span className="truncate uppercase">
              {product.productCode.trim()}
            </span>
          )}
          <span className="shrink-0 font-mono text-[10px] text-pink-text/55">
            {product.productCode.trim()}
          </span>
        </div>

        <Link href={`/products/${product.id}`}>
          <h3
            className="line-clamp-2 min-h-10 text-sm font-semibold leading-snug text-foreground transition-colors group-hover:text-pink-primary"
            title={product.name}
          >
            {product.name.trim()}
          </h3>
        </Link>

        {/* Rental status: not rented / rented until ... */}
        <RentalStatusBadge status={product.rental} isComing={isComing} />

        {/* Dual Pricing: Giá thuê & Giá mua */}
        <div className="mt-2.5 space-y-1.5 rounded-xl border border-pink-border/60 bg-pink-surface/70 p-2">
          <div
            className={`flex items-center justify-between gap-1.5 rounded-lg px-2 py-1 transition-colors ${
              mode === "rent" ? "bg-white ring-1 ring-pink-primary/40" : ""
            }`}
          >
            <span
              className={`text-[11px] font-semibold ${
                mode === "rent" ? "text-pink-primary" : "text-pink-text/80"
              }`}
            >
              Giá thuê
            </span>
            <div className="flex flex-col items-end">
              <span className="text-sm font-bold text-pink-primary">
                {formatVND(product.rentalPrice)}
                <span className="text-[10px] font-semibold text-pink-text/70">
                  /ngày
                </span>
              </span>
              {hasRentalDiscount && (
                <span className="text-[11px] text-foreground/40 line-through">
                  {formatVND(product.originalRentalPrice)}
                </span>
              )}
            </div>
          </div>

          <div
            className={`flex items-baseline justify-between gap-1.5 rounded-lg px-2 py-1 transition-colors ${
              mode === "buy" ? "bg-white ring-1 ring-pink-text/40" : ""
            }`}
          >
            <span
              className={`text-[11px] font-semibold ${
                mode === "buy" ? "text-pink-text" : "text-foreground/70"
              }`}
            >
              Giá mua
            </span>
            <span className="text-xs font-bold text-foreground/90">
              {formatVND(purchasePrice)}
            </span>
          </div>
        </div>

        {/* Quick Mode Toggle (Thuê / Mua) + Add to Cart */}
        <div className="mt-3 flex flex-col gap-2 pt-1">
          <div
            className="grid grid-cols-2 gap-1.5"
            role="radiogroup"
            aria-label="Chọn hình thức"
          >
            <button
              type="button"
              role="radio"
              aria-checked={mode === "rent"}
              onClick={() => setMode("rent")}
              className={`flex cursor-pointer items-center justify-center gap-1 rounded-lg border py-1.5 text-xs font-bold transition-all ${
                mode === "rent"
                  ? "border-pink-primary bg-pink-primary text-white shadow-xs"
                  : "border-pink-border bg-white text-pink-text hover:border-pink-primary hover:bg-pink-soft/70"
              }`}
            >
              {mode === "rent" && (
                <Check className="h-3.5 w-3.5 stroke-[2.5]" />
              )}
              <span>Thuê</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={mode === "buy"}
              onClick={() => setMode("buy")}
              className={`flex cursor-pointer items-center justify-center gap-1 rounded-lg border py-1.5 text-xs font-bold transition-all ${
                mode === "buy"
                  ? "border-pink-text bg-pink-text text-white shadow-xs"
                  : "border-pink-border bg-white text-pink-text hover:border-pink-text hover:bg-pink-soft/70"
              }`}
            >
              {mode === "buy" && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
              <span>Mua</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleAddToCart}
            disabled={rentDisabled}
            className={`flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-all disabled:cursor-not-allowed ${
              rentDisabled
                ? "bg-violet-100 text-violet-700"
                : justAdded
                  ? "bg-emerald-500 text-white"
                  : "bg-pink-primary text-white hover:bg-pink-primary-hover active:scale-[0.98]"
            }`}
          >
            {rentDisabled ? (
              <>
                <Clock className="h-3.5 w-3.5" />
                <span>Sắp về hàng</span>
              </>
            ) : justAdded ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Đã thêm vào giỏ</span>
              </>
            ) : (
              <>
                <ShoppingBag className="h-3.5 w-3.5" />
                <span>Thêm vào giỏ</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}

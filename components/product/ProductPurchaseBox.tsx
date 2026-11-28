"use client";

import { useState } from "react";
import { Check, ShoppingBag, Sparkles } from "lucide-react";
import { INSTAGRAM_URL, formatVND } from "@/lib/constants";
import { useCartStore } from "@/stores/use-cart-store";
import type { CartMode, Product } from "@/types/store";

interface ProductPurchaseBoxProps {
  product: Product & {
    washingInstructions?: string;
  };
}

export function ProductPurchaseBox({ product }: ProductPurchaseBoxProps) {
  const addItem = useCartStore((s) => s.addItem);
  const [mode, setMode] = useState<CartMode>("rent");
  const [justAdded, setJustAdded] = useState(false);

  const purchasePrice = product.salePrice ?? product.originalPrice;
  const hasRentalDiscount =
    typeof product.originalRentalPrice === "number" &&
    product.originalRentalPrice > product.rentalPrice;

  const handleAddToCart = () => {
    addItem(product, mode);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1500);
  };

  return (
    <div className="space-y-5">
      {/* Mode selector + pricing */}
      <div className="rounded-2xl border border-pink-border/80 bg-pink-surface/70 p-4 space-y-3">
        <div
          className="grid grid-cols-2 gap-2"
          role="radiogroup"
          aria-label="Chọn hình thức"
        >
          <button
            type="button"
            role="radio"
            aria-checked={mode === "rent"}
            onClick={() => setMode("rent")}
            className={`flex cursor-pointer flex-col items-start rounded-xl border p-3 text-left transition-all ${
              mode === "rent"
                ? "border-pink-primary bg-white ring-2 ring-pink-primary/20 shadow-2xs"
                : "border-pink-border/80 bg-white/60 hover:border-pink-primary/60"
            }`}
          >
            <span className="text-xs font-semibold text-pink-text/80">
              Giá thuê
            </span>
            <span className="mt-0.5 text-lg font-bold text-pink-primary">
              {formatVND(product.rentalPrice)}
            </span>
            {hasRentalDiscount && (
              <span className="text-xs text-foreground/45 line-through">
                {formatVND(product.originalRentalPrice)}
              </span>
            )}
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={mode === "buy"}
            onClick={() => setMode("buy")}
            className={`flex cursor-pointer flex-col items-start rounded-xl border p-3 text-left transition-all ${
              mode === "buy"
                ? "border-pink-text bg-white ring-2 ring-pink-text/20 shadow-2xs"
                : "border-pink-border/80 bg-white/60 hover:border-pink-text/60"
            }`}
          >
            <span className="text-xs font-semibold text-foreground/70">
              Giá mua
            </span>
            <span className="mt-0.5 text-lg font-bold text-foreground">
              {formatVND(purchasePrice)}
            </span>
          </button>
        </div>

        {typeof product.depositPrice === "number" && product.depositPrice > 0 && (
          <div className="flex items-center justify-between rounded-xl bg-white/80 px-3 py-2 text-xs">
            <span className="text-foreground/70">Tiền cọc thuê (hoàn 100% khi trả đồ)</span>
            <span className="font-bold text-foreground">
              {formatVND(product.depositPrice)}
            </span>
          </div>
        )}

        {product.moreInfo && (
          <div className="flex items-start gap-2 rounded-xl bg-pink-soft/70 px-3 py-2 text-xs font-medium text-pink-text">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pink-primary" />
            <span>{product.moreInfo}</span>
          </div>
        )}
      </div>

      {/* Add to cart */}
      <button
        type="button"
        onClick={handleAddToCart}
        className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-bold shadow-sm transition-all ${
          justAdded
            ? "bg-emerald-500 text-white"
            : "bg-pink-primary text-white hover:bg-pink-primary-hover active:scale-[0.99]"
        }`}
      >
        {justAdded ? (
          <>
            <Check className="h-4 w-4" />
            <span>Đã thêm vào giỏ hàng</span>
          </>
        ) : (
          <>
            <ShoppingBag className="h-4 w-4" />
            <span>
              {mode === "rent" ? "Thuê mẫu này ngay" : "Thêm vào giỏ mua"}
            </span>
          </>
        )}
      </button>

      {/* Instagram Support Channel Card */}
      <a
        href={INSTAGRAM_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="group flex items-center gap-3.5 rounded-2xl border border-pink-border bg-linear-to-r from-white via-pink-surface/70 to-pink-soft/60 p-4 transition-all hover:border-pink-primary hover:shadow-sm"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-linear-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white shadow-sm transition-transform group-hover:scale-105">
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
            <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
          </svg>
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-foreground group-hover:text-pink-primary">
            Tư vấn chi tiết qua Instagram
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-foreground/70">
            Truy cập trang Instagram của Lily Store để được tư vấn size, lịch
            thuê và gợi ý phối đồ chi tiết hơn nhé!
          </p>
        </div>
      </a>
    </div>
  );
}

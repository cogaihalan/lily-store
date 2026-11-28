"use client";

import { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { formatVND } from "@/lib/constants";
import { useCartStore } from "@/stores/use-cart-store";

const emptySubscribe = () => () => {};

export function MiniCartDrawer() {
  const isOpen = useCartStore((s) => s.isOpen);
  const storeItems = useCartStore((s) => s.items);
  const closeCart = useCartStore((s) => s.closeCart);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const clearCart = useCartStore((s) => s.clearCart);

  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const items = hydrated ? storeItems : [];

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCart();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, closeCart]);

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

  return (
    <>
      {/* Pure-opacity GPU backdrop (no backdrop-blur animation jank) */}
      <div
        onClick={closeCart}
        aria-hidden="true"
        className={`fixed inset-0 z-60 bg-black/35 transition-opacity duration-300 ease-out ${
          isOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
      />

      {/* Independent GPU-composited slide-over panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-hidden={!isOpen}
        aria-label="Giỏ hàng của bạn"
        className={`fixed inset-y-0 right-0 z-60 flex h-full w-full max-w-md transform-gpu flex-col bg-white shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] will-change-transform ${
          isOpen
            ? "pointer-events-auto translate-x-0"
            : "pointer-events-none translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-pink-border bg-pink-header/60 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-pink-primary" />
            <h2 className="font-display text-lg font-bold text-pink-text">
              Giỏ hàng ({totalItems})
            </h2>
          </div>
          <button
            type="button"
            onClick={closeCart}
            className="rounded-full p-1.5 text-pink-text transition-colors hover:bg-white/70 hover:text-pink-primary"
            aria-label="Đóng giỏ hàng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-pink-soft text-pink-primary">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <p className="text-sm font-medium text-foreground/80">
                Giỏ hàng của bạn đang trống
              </p>
              <Link
                href="/all-categories"
                onClick={closeCart}
                className="rounded-full bg-pink-primary px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-pink-primary-hover"
              >
                Khám phá sản phẩm
              </Link>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => (
                <li
                  key={item.key}
                  className="flex gap-3.5 rounded-xl border border-pink-border/70 bg-pink-surface/40 p-3"
                >
                  <div className="h-24 w-18 shrink-0 overflow-hidden rounded-lg border border-pink-border/60 bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            item.mode === "rent"
                              ? "bg-pink-primary/15 text-pink-primary"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {item.mode === "rent" ? "Thuê đồ" : "Mua sản phẩm"}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeItem(item.key)}
                          className="text-pink-text/60 transition-colors hover:text-red-500"
                          aria-label={`Xóa ${item.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="line-clamp-2 text-xs font-semibold text-foreground">
                        {item.name}
                      </p>
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-sm font-bold text-pink-primary">
                        {formatVND(item.unitPrice)}
                      </span>
                      <div className="flex items-center rounded-lg border border-pink-border bg-white">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.key, item.quantity - 1)
                          }
                          className="p-1 text-pink-text hover:text-pink-primary"
                          aria-label="Giảm số lượng"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-7 text-center text-xs font-semibold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.key, item.quantity + 1)
                          }
                          className="p-1 text-pink-text hover:text-pink-primary"
                          aria-label="Tăng số lượng"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-pink-border bg-pink-surface/70 px-5 py-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-medium text-pink-text">
                Tạm tính
              </span>
              <span className="text-lg font-bold text-pink-primary">
                {formatVND(subtotal)}
              </span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={clearCart}
                className="rounded-xl border border-pink-border bg-white px-3.5 py-2.5 text-xs font-semibold text-pink-text transition-colors hover:border-pink-primary hover:text-pink-primary"
              >
                Xóa hết
              </button>
              <button
                type="button"
                onClick={closeCart}
                className="flex-1 rounded-xl bg-pink-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-pink-primary-hover"
              >
                Tiếp tục đặt hàng
              </button>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}

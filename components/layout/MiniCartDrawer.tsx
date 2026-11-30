"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { CalendarDays, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { RentalCalendarDialog } from "@/components/rental/RentalCalendarDialog";
import { useStartRentalCheckout } from "@/hooks/use-start-rental-checkout";
import { formatVND } from "@/lib/constants";
import {
  DEFAULT_RENTAL_DAYS,
  formatDateVN,
  isValidIsoDate,
  quoteRental,
  rentalEndDate,
  type ProductRentalStatus,
} from "@/lib/rental";
import { getCartLineTotal, useCartStore } from "@/stores/use-cart-store";
import type { CartItem } from "@/types/store";

const emptySubscribe = () => () => {};

/** A rent line is ready to order once it has a valid start date. */
function getRentLineIssue(item: CartItem): string | null {
  if (!item.startDate || !isValidIsoDate(item.startDate)) {
    return "Vui lòng chọn lịch thuê.";
  }
  if (item.availableFrom && item.startDate < item.availableFrom) {
    return `Sản phẩm đang được thuê, có thể thuê từ ${formatDateVN(item.availableFrom)}.`;
  }
  return null;
}

export function MiniCartDrawer() {
  const isOpen = useCartStore((s) => s.isOpen);
  const storeItems = useCartStore((s) => s.items);
  const closeCart = useCartStore((s) => s.closeCart);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const setRentalOptions = useCartStore((s) => s.setRentalOptions);
  const removeItem = useCartStore((s) => s.removeItem);
  const clearCart = useCartStore((s) => s.clearCart);
  const { startCheckout } = useStartRentalCheckout();

  // Calendar dialog state for editing a rent item's schedule from the cart
  const [calendarItem, setCalendarItem] = useState<CartItem | null>(null);
  const [calendarStatus, setCalendarStatus] =
    useState<ProductRentalStatus | null>(null);
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [calendarError, setCalendarError] = useState<string | null>(null);

  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const items = hydrated ? storeItems : [];

  useEffect(() => {
    if (!isOpen || calendarItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCart();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, calendarItem, closeCart]);

  const openCalendarForItem = async (item: CartItem) => {
    setCalendarItem(item);
    setCalendarStatus(null);
    setCalendarError(null);
    setCalendarLoading(true);
    try {
      const res = await fetch(`/api/products/${item.productId}/availability`);
      const data = (await res.json().catch(() => ({}))) as {
        rental?: ProductRentalStatus;
        error?: string;
      };
      if (!res.ok || !data.rental) {
        setCalendarError(
          data.error ?? "Không thể tải lịch thuê, vui lòng thử lại.",
        );
        return;
      }
      setCalendarStatus(data.rental);
    } catch {
      setCalendarError("Lỗi kết nối, vui lòng thử lại sau.");
    } finally {
      setCalendarLoading(false);
    }
  };

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + getCartLineTotal(i), 0);
  const rentItems = items.filter((i) => i.mode === "rent");
  const rentBlocked = rentItems.some((i) => getRentLineIssue(i) !== null);

  const handleRentCheckout = () => {
    if (rentItems.length === 0 || rentBlocked) return;
    startCheckout({
      fromCart: true,
      lines: rentItems.map((item) => ({
        productId: item.productId,
        name: item.name,
        imageUrl: item.imageUrl,
        pricePerDay: item.unitPrice,
        days: item.rentalDays ?? DEFAULT_RENTAL_DAYS,
        startDate: item.startDate as string,
      })),
    });
  };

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
              {items.map((item) => {
                const isRent = item.mode === "rent";
                const days = item.rentalDays ?? DEFAULT_RENTAL_DAYS;
                const quote = quoteRental(item.unitPrice, days);
                const issue = isRent ? getRentLineIssue(item) : null;
                const hasValidStart =
                  Boolean(item.startDate) && isValidIsoDate(item.startDate);
                const endDate = hasValidStart
                  ? rentalEndDate(item.startDate as string, days)
                  : "";

                return (
                  <li
                    key={item.key}
                    className="flex gap-3.5 rounded-xl border border-pink-border/70 bg-pink-surface/40 p-3"
                  >
                    <div className="h-24 w-18 shrink-0 overflow-hidden rounded-lg border border-pink-border/60 bg-white">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <div className="mb-1 flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                              isRent
                                ? "bg-pink-primary/15 text-pink-primary"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {isRent ? "Thuê đồ" : "Mua sản phẩm"}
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

                      {isRent ? (
                        <div className="mt-2 space-y-1.5">
                          <button
                            type="button"
                            onClick={() => openCalendarForItem(item)}
                            className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-pink-border bg-white px-2.5 py-1.5 text-left text-[11px] transition-colors hover:border-pink-primary hover:bg-pink-soft/40"
                          >
                            <span className="flex min-w-0 items-center gap-1.5 text-foreground/80">
                              <CalendarDays className="h-3.5 w-3.5 shrink-0 text-pink-primary" />
                              <span className="truncate font-medium">
                                {hasValidStart
                                  ? days === 1
                                    ? `${formatDateVN(item.startDate as string)} (1 ngày)`
                                    : `${formatDateVN(item.startDate as string)} → ${formatDateVN(endDate)} (${days} ngày)`
                                  : "Chọn ngày trên lịch"}
                              </span>
                            </span>
                            <span className="shrink-0 font-bold text-pink-primary">
                              {hasValidStart ? "Đổi lịch" : "Chọn"}
                            </span>
                          </button>

                          {issue && (
                            <p className="text-[11px] font-medium text-rose-600">
                              {issue}
                            </p>
                          )}

                          <div className="flex items-baseline justify-between">
                            <span className="text-[11px] text-foreground/55">
                              {formatVND(item.unitPrice)} × {days} ngày
                              {quote.discount > 0 && (
                                <span className="ml-1 font-semibold text-emerald-600">
                                  -{formatVND(quote.discount)}
                                </span>
                              )}
                            </span>
                            <span className="text-sm font-bold text-pink-primary">
                              {formatVND(quote.total)}
                            </span>
                          </div>
                        </div>
                      ) : (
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
                      )}
                    </div>
                  </li>
                );
              })}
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
              {rentItems.length > 0 ? (
                <button
                  type="button"
                  onClick={handleRentCheckout}
                  disabled={rentBlocked}
                  className="flex-1 cursor-pointer rounded-xl bg-pink-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-pink-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Đặt thuê ({rentItems.length} món)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={closeCart}
                  className="flex-1 rounded-xl bg-pink-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-pink-primary-hover"
                >
                  Tiếp tục đặt hàng
                </button>
              )}
            </div>
            {rentItems.length > 0 && (
              <p className="mt-2 text-center text-[11px] text-foreground/55">
                Đặt thuê yêu cầu đăng nhập.
              </p>
            )}
          </div>
        )}
      </aside>

      {/* Reusable calendar dialog (z-70, sits above the cart drawer) */}
      <RentalCalendarDialog
        open={Boolean(calendarItem)}
        onClose={() => setCalendarItem(null)}
        productName={calendarItem?.name ?? ""}
        pricePerDay={calendarItem?.unitPrice ?? 0}
        status={calendarStatus}
        loading={calendarLoading}
        error={calendarError}
        initialStartDate={calendarItem?.startDate ?? null}
        initialDays={calendarItem?.rentalDays ?? DEFAULT_RENTAL_DAYS}
        onConfirm={({ startDate, days }) => {
          if (!calendarItem) return;
          setRentalOptions(calendarItem.key, {
            startDate,
            days,
            availableFrom: calendarStatus?.availableFrom,
          });
        }}
      />
    </>
  );
}

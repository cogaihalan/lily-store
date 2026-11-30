"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  Check,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { RentalCalendarDialog } from "@/components/rental/RentalCalendarDialog";
import { RentalStatusBadge } from "@/components/rental/RentalStatusBadge";
import { useStartRentalCheckout } from "@/hooks/use-start-rental-checkout";
import {
  IMAGE_SIZE,
  INSTAGRAM_URL,
  formatVND,
  getImageUrl,
} from "@/lib/constants";
import {
  DEFAULT_RENTAL_DAYS,
  findConflict,
  formatDateVN,
  isValidIsoDate,
  quoteRental,
  rentalEndDate,
  type RentalDays,
} from "@/lib/rental";
import { useCartStore } from "@/stores/use-cart-store";
import type { CartMode, Product } from "@/types/store";

interface ProductPurchaseBoxProps {
  product: Product & {
    washingInstructions?: string;
  };
}

export function ProductPurchaseBox({ product }: ProductPurchaseBoxProps) {
  const addItem = useCartStore((s) => s.addItem);
  const { startCheckout } = useStartRentalCheckout();
  const [mode, setMode] = useState<CartMode>("rent");
  const [justAdded, setJustAdded] = useState(false);
  const [days, setDays] = useState<RentalDays>(DEFAULT_RENTAL_DAYS);
  const [pickedStart, setPickedStart] = useState<string | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);

  const purchasePrice = product.salePrice ?? product.originalPrice;
  const hasRentalDiscount =
    typeof product.originalRentalPrice === "number" &&
    product.originalRentalPrice > product.rentalPrice;

  // --- Rental schedule -------------------------------------------------------
  const rental = product.rental;
  const earliestStart = rental?.availableFrom ?? "";
  // Fall back to the earliest free day if nothing (valid) was picked.
  const startDate =
    pickedStart && isValidIsoDate(pickedStart) && pickedStart >= earliestStart
      ? pickedStart
      : earliestStart;
  const endDate = startDate ? rentalEndDate(startDate, days) : "";
  const conflict =
    rental && startDate
      ? findConflict(rental.bookedRanges, startDate, endDate)
      : null;
  const quote = quoteRental(product.rentalPrice, days);

  // Coming-soon products are not in stock yet, so they can't be rented.
  const isComing = Boolean(product.isComing);
  const rentUnavailableReason =
    product.canBeRented === false ? "Sản phẩm này hiện không cho thuê." : null;
  const canSchedule = !isComing && !rentUnavailableReason;
  const rentBlocked =
    isComing ||
    Boolean(rentUnavailableReason) ||
    !startDate ||
    Boolean(conflict);

  const handleAddRentToCart = () => {
    if (rentBlocked) return;
    addItem(product, "rent", { days, startDate });
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1500);
  };

  const handleRentNow = () => {
    if (rentBlocked) return;
    startCheckout({
      fromCart: false,
      lines: [
        {
          productId: product.id,
          name: product.name.trim(),
          imageUrl: getImageUrl(product.primaryImageUrl, IMAGE_SIZE.thumb),
          pricePerDay: product.rentalPrice,
          days,
          startDate,
        },
      ],
    });
  };

  const handleAddBuyToCart = () => {
    addItem(product, "buy");
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1500);
  };

  return (
    <div className="space-y-5">
      {/* Mode selector + pricing */}
      <div className="space-y-3 rounded-2xl border border-pink-border/80 bg-pink-surface/70 p-4">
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
              <span className="text-xs font-semibold text-pink-text/70">
                {" "}
                / ngày
              </span>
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

        {typeof product.depositPrice === "number" &&
          product.depositPrice > 0 && (
            <div className="flex items-center justify-between rounded-xl bg-white/80 px-3 py-2 text-xs">
              <span className="text-foreground/70">
                Tiền cọc thuê (hoàn 100% khi trả đồ)
              </span>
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

      {mode === "rent" ? (
        <>
          {/* Rental status + schedule picker trigger */}
          <div className="space-y-3 rounded-2xl border border-pink-border/80 bg-white p-4">
            <RentalStatusBadge
              status={rental}
              isComing={isComing}
              variant="full"
            />

            {rentUnavailableReason && (
              <p
                role="alert"
                className="flex items-start gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800"
              >
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{rentUnavailableReason}</span>
              </p>
            )}

            {canSchedule && (
              <>
                <div className="rounded-xl bg-emerald-50/80 px-3 py-2 text-[11px] font-medium text-emerald-800">
                  Ưu đãi thuê nhiều ngày: <strong>từ 3 ngày giảm 20.000₫</strong>{" "}
                  · <strong>từ 7 ngày giảm 50.000₫</strong>
                </div>

                <button
                  type="button"
                  onClick={() => setCalendarOpen(true)}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-pink-border bg-pink-surface/50 px-3.5 py-3 text-left transition-colors hover:border-pink-primary hover:bg-pink-soft/40"
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                      <CalendarDays className="h-4 w-4 shrink-0 text-pink-primary" />
                      <span>Lịch thuê đã chọn</span>
                    </p>
                    <p className="mt-0.5 text-xs text-foreground/75">
                      {startDate
                        ? days === 1
                          ? `${formatDateVN(startDate)} (1 ngày)`
                          : `${formatDateVN(startDate)} → ${formatDateVN(endDate)} (${days} ngày)`
                        : "Bấm để chọn ngày trên lịch"}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-white px-2.5 py-1.5 text-xs font-bold text-pink-primary ring-1 ring-pink-border">
                    Chọn lịch
                  </span>
                </button>

                {conflict && (
                  <p
                    role="alert"
                    className="flex items-start gap-1.5 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600"
                  >
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>
                      Sản phẩm đã có lịch thuê từ{" "}
                      {formatDateVN(conflict.startDate)} đến{" "}
                      {formatDateVN(conflict.endDate)}. Vui lòng chọn ngày khác.
                    </span>
                  </p>
                )}

                <div className="flex items-center justify-between border-t border-pink-border/60 pt-3">
                  <div>
                    <span className="text-xs font-semibold text-foreground/70">
                      Tổng tiền thuê ({days} ngày)
                    </span>
                    <p className="text-[11px] text-foreground/55">
                      {formatVND(product.rentalPrice)} × {days} ngày
                    </p>
                  </div>
                  <span className="text-right">
                    <span className="text-lg font-bold text-pink-primary">
                      {formatVND(quote.total)}
                    </span>
                    {quote.discount > 0 && (
                      <span className="block text-[11px] font-semibold text-emerald-600">
                        Đã giảm {formatVND(quote.discount)}
                      </span>
                    )}
                  </span>
                </div>
              </>
            )}
          </div>

          <div className="grid grid-cols-5 gap-2">
            <button
              type="button"
              onClick={handleRentNow}
              disabled={rentBlocked}
              className="col-span-3 flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-pink-primary px-4 py-3.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-pink-primary-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CalendarDays className="h-4 w-4" />
              <span>{isComing ? "Sắp về hàng" : "Thuê ngay"}</span>
            </button>
            <button
              type="button"
              onClick={handleAddRentToCart}
              disabled={rentBlocked}
              className={`col-span-2 flex cursor-pointer items-center justify-center gap-1.5 rounded-2xl border px-3 py-3.5 text-sm font-bold transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                justAdded
                  ? "border-emerald-500 bg-emerald-500 text-white"
                  : "border-pink-primary bg-white text-pink-primary hover:bg-pink-soft"
              }`}
            >
              {justAdded ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Đã thêm</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="h-4 w-4" />
                  <span>Thêm vào giỏ</span>
                </>
              )}
            </button>
          </div>
          {!isComing && (
            <p className="-mt-2 text-center text-[11px] text-foreground/55">
              Cần đăng nhập để đặt thuê. Cửa hàng sẽ liên hệ xác nhận lịch thuê.
            </p>
          )}
        </>
      ) : (
        <button
          type="button"
          onClick={handleAddBuyToCart}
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
              <span>Thêm vào giỏ mua</span>
            </>
          )}
        </button>
      )}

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

      {/* Reusable calendar modal */}
      <RentalCalendarDialog
        open={calendarOpen}
        onClose={() => setCalendarOpen(false)}
        productName={product.name.trim()}
        pricePerDay={product.rentalPrice}
        status={rental ?? null}
        initialStartDate={startDate}
        initialDays={days}
        onConfirm={({ startDate: nextStart, days: nextDays }) => {
          setPickedStart(nextStart);
          setDays(nextDays);
        }}
      />
    </div>
  );
}

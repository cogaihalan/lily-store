"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CalendarDays, Loader2, X } from "lucide-react";
import { RentalCalendar } from "@/components/rental/RentalCalendar";
import { formatVND } from "@/lib/constants";
import {
  DEFAULT_RENTAL_DAYS,
  MAX_RENTAL_DAYS,
  daysBetweenInclusive,
  findConflict,
  formatDateVN,
  isValidIsoDate,
  quoteRental,
  rentalEndDate,
  type ProductRentalStatus,
} from "@/lib/rental";

interface RentalCalendarDialogProps {
  open: boolean;
  onClose: () => void;
  productName: string;
  pricePerDay: number;
  status: ProductRentalStatus | null;
  loading?: boolean;
  error?: string | null;
  initialStartDate?: string | null;
  initialDays?: number;
  onConfirm: (selection: { startDate: string; days: number }) => void;
}

function RentalCalendarDialogBody({
  onClose,
  productName,
  pricePerDay,
  status,
  loading = false,
  error = null,
  initialStartDate,
  initialDays = DEFAULT_RENTAL_DAYS,
  onConfirm,
}: Omit<RentalCalendarDialogProps, "open">) {
  const fallbackStart = status?.availableFrom ?? status?.today ?? "";
  const resolvedInitialStart =
    initialStartDate &&
    isValidIsoDate(initialStartDate) &&
    (!status?.today || initialStartDate >= status.today)
      ? initialStartDate
      : fallbackStart;

  const [startDate, setStartDate] = useState(resolvedInitialStart);
  const [endDate, setEndDate] = useState(() =>
    resolvedInitialStart
      ? rentalEndDate(resolvedInitialStart, Math.max(1, initialDays))
      : "",
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  const effectiveStart = startDate || fallbackStart;
  const effectiveEnd =
    endDate && effectiveStart && endDate >= effectiveStart
      ? endDate
      : effectiveStart
        ? rentalEndDate(effectiveStart, Math.max(1, initialDays))
        : "";

  const days =
    effectiveStart && effectiveEnd
      ? daysBetweenInclusive(effectiveStart, effectiveEnd)
      : 0;
  const tooLong = days > MAX_RENTAL_DAYS;
  const conflict =
    status && effectiveStart && effectiveEnd
      ? findConflict(status.bookedRanges, effectiveStart, effectiveEnd)
      : null;
  const quote = days > 0 ? quoteRental(pricePerDay, days) : null;
  const canConfirm =
    Boolean(status) &&
    !loading &&
    Boolean(effectiveStart) &&
    days >= 1 &&
    !tooLong &&
    !conflict;

  return (
    <div
      className="fixed inset-0 z-70 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Chọn lịch thuê"
        className="relative max-h-[92vh] w-full max-w-2xl rounded-xl overflow-y-auto border border-pink-border bg-white p-5 shadow-2xl sm:p-6"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="absolute top-4 right-4 cursor-pointer rounded-full p-1.5 text-foreground/50 transition-colors hover:bg-pink-soft hover:text-pink-primary"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="pr-8">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-foreground">
            <CalendarDays className="h-5 w-5 text-pink-primary" />
            <span>Chọn lịch thuê</span>
          </h2>
          <p className="mt-0.5 line-clamp-1 text-xs text-foreground/65">
            {productName} · {formatVND(pricePerDay)}/ngày
          </p>
        </div>

        {/* Discount tier note */}
        <div className="mt-3.5 rounded-xl bg-emerald-50/80 px-3 py-2 text-[11px] font-medium text-emerald-800">
          Ưu đãi theo số ngày thuê: <strong>từ 3 ngày giảm 20.000₫</strong> ·{" "}
          <strong>từ 7 ngày giảm 50.000₫</strong>
        </div>

        {/* Calendar body */}
        <div className="mt-3.5">
          {loading ? (
            <div className="flex h-64 flex-col items-center justify-center gap-2 rounded-2xl border border-pink-border/70 bg-pink-surface/35 text-xs text-foreground/60">
              <Loader2 className="h-5 w-5 animate-spin text-pink-primary" />
              <span>Đang tải lịch thuê...</span>
            </div>
          ) : error ? (
            <p
              role="alert"
              className="rounded-xl bg-rose-50 px-3 py-3 text-xs font-medium text-rose-600"
            >
              {error}
            </p>
          ) : status ? (
            <RentalCalendar
              status={status}
              startDate={effectiveStart}
              endDate={effectiveEnd}
              onSelectRange={(s, e) => {
                setStartDate(s);
                setEndDate(e);
              }}
            />
          ) : null}
        </div>

        {/* Validation warnings */}
        {conflict && (
          <p
            role="alert"
            className="mt-3 flex items-start gap-1.5 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600"
          >
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              Khoảng ngày chọn bị trùng lịch đã có từ{" "}
              {formatDateVN(conflict.startDate)} đến{" "}
              {formatDateVN(conflict.endDate)}. Vui lòng chọn khoảng ngày khác.
            </span>
          </p>
        )}

        {tooLong && (
          <p
            role="alert"
            className="mt-3 flex items-start gap-1.5 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600"
          >
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              Tối đa {MAX_RENTAL_DAYS} ngày cho mỗi lượt thuê (bạn đang chọn{" "}
              {days} ngày).
            </span>
          </p>
        )}

        {/* Summary & confirm */}
        {quote && effectiveStart && effectiveEnd && (
          <div className="mt-3.5 flex flex-wrap gap-2 items-center justify-between rounded-xl bg-pink-surface/70 px-3.5 py-2.5">
            <div>
              <p className="text-xs font-bold text-foreground">
                {days} ngày · {formatDateVN(effectiveStart)}
                {days > 1 && ` → ${formatDateVN(effectiveEnd)}`}
              </p>
              <p className="text-[11px] text-foreground/65">
                {formatVND(pricePerDay)} × {days} ngày
                {quote.discount > 0 && (
                  <span className="ml-1 font-semibold text-emerald-600">
                    (giảm {formatVND(quote.discount)})
                  </span>
                )}
              </p>
            </div>
            <span className="text-base font-bold text-pink-primary">
              {formatVND(quote.total)}
            </span>
          </div>
        )}

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl border border-pink-border px-4 py-2.5 text-xs font-semibold text-pink-text transition-colors hover:border-pink-primary hover:text-pink-primary"
          >
            Huỷ
          </button>
          <button
            type="button"
            disabled={!canConfirm}
            onClick={() => {
              if (!canConfirm) return;
              onConfirm({ startDate: effectiveStart, days });
              onClose();
            }}
            className="flex-1 cursor-pointer rounded-xl bg-pink-primary px-4 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-pink-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            Xác nhận lịch thuê
          </button>
        </div>
      </div>
    </div>
  );
}

export function RentalCalendarDialog(props: RentalCalendarDialogProps) {
  if (!props.open) return null;
  return (
    <RentalCalendarDialogBody
      key={`${props.productName}-${props.initialStartDate ?? ""}-${props.initialDays ?? 1}-${props.status ? "ready" : "loading"}`}
      {...props}
    />
  );
}

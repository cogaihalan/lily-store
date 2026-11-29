"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, Loader2, LogIn } from "lucide-react";
import { IMAGE_SIZE, formatVND, getImageUrl } from "@/lib/constants";
import type { RentalDto } from "@/lib/db/rentals";
import {
  RENTAL_STATUS_LABEL,
  formatDateVN,
  type RentalStatus,
} from "@/lib/rental";
import { useUIStore } from "@/stores/use-ui-store";

const STATUS_STYLE: Record<RentalStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  confirmed: "bg-emerald-100 text-emerald-800",
  returned: "bg-slate-100 text-slate-700",
  cancelled: "bg-rose-100 text-rose-700",
};

export function RentalLoginPrompt() {
  const openAuthModal = useUIStore((s) => s.openAuthModal);
  return (
    <div className="mx-auto max-w-md rounded-3xl border border-pink-border bg-white p-8 text-center">
      <LogIn className="mx-auto h-10 w-10 text-pink-primary" />
      <h2 className="mt-3 font-display text-lg font-bold text-foreground">
        Đăng nhập để xem đơn thuê
      </h2>
      <p className="mt-1.5 text-sm text-foreground/65">
        Các món bạn đã đặt thuê được lưu theo tài khoản của bạn.
      </p>
      <button
        type="button"
        onClick={() =>
          openAuthModal({ tab: "login", nextPath: "/account/rentals" })
        }
        className="mt-5 cursor-pointer rounded-xl bg-pink-primary px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-pink-primary-hover"
      >
        Đăng nhập
      </button>
    </div>
  );
}

export function MyRentalsList({ rentals }: { rentals: RentalDto[] }) {
  const router = useRouter();
  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleCancel = async (id: number) => {
    setError(null);
    setCancellingId(id);
    try {
      const res = await fetch(`/api/rentals/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "cancelled" }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Không thể huỷ đơn thuê, vui lòng thử lại.");
        return;
      }
      setConfirmingId(null);
      router.refresh();
    } catch {
      setError("Lỗi kết nối, vui lòng thử lại sau.");
    } finally {
      setCancellingId(null);
    }
  };

  if (rentals.length === 0) {
    return (
      <div className="rounded-3xl border border-pink-border bg-white p-10 text-center">
        <CalendarDays className="mx-auto h-10 w-10 text-pink-primary/60" />
        <p className="mt-3 text-sm font-medium text-foreground/80">
          Bạn chưa đặt thuê món nào.
        </p>
        <Link
          href="/all-categories"
          className="mt-4 inline-block rounded-full bg-pink-primary px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-pink-primary-hover"
        >
          Khám phá sản phẩm
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <p
          role="alert"
          className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600"
        >
          {error}
        </p>
      )}
      <ul className="space-y-3">
        {rentals.map((rental) => (
          <li
            key={rental.id}
            className="flex gap-4 rounded-2xl border border-pink-border/80 bg-white p-3.5"
          >
            <Link
              href={`/products/${rental.productId}`}
              className="h-28 w-21 shrink-0 overflow-hidden rounded-xl border border-pink-border/60 bg-pink-surface"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={getImageUrl(rental.productImageUrl, IMAGE_SIZE.thumb)}
                alt={rental.productName}
                className="h-full w-full object-cover object-top"
                loading="lazy"
              />
            </Link>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLE[rental.status]}`}
                >
                  {RENTAL_STATUS_LABEL[rental.status]}
                </span>
                <span className="font-mono text-[11px] text-foreground/50">
                  #{rental.id} · {rental.productCode.trim()}
                </span>
              </div>

              <Link
                href={`/products/${rental.productId}`}
                className="mt-1 line-clamp-2 text-sm font-semibold text-foreground transition-colors hover:text-pink-primary"
              >
                {rental.productName}
              </Link>

              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-foreground/70">
                <CalendarDays className="h-3.5 w-3.5 shrink-0 text-pink-primary" />
                {rental.days} ngày · {formatDateVN(rental.startDate)}
                {rental.days > 1 && ` → ${formatDateVN(rental.endDate)}`}
              </p>

              <p className="mt-1 text-sm font-bold text-pink-primary">
                {formatVND(rental.totalPrice)}
                {rental.discount > 0 && (
                  <span className="ml-1.5 text-[11px] font-semibold text-emerald-600">
                    (đã giảm {formatVND(rental.discount)})
                  </span>
                )}
              </p>
              {rental.depositPrice ? (
                <p className="text-[11px] text-foreground/55">
                  Tiền cọc: {formatVND(rental.depositPrice)} (hoàn khi trả đồ)
                </p>
              ) : null}

              {rental.canCancel && (
                <div className="mt-2.5">
                  {confirmingId === rental.id ? (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-medium text-foreground/70">
                        Huỷ đơn thuê này?
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCancel(rental.id)}
                        disabled={cancellingId === rental.id}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                      >
                        {cancellingId === rental.id && (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        )}
                        Huỷ đơn
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingId(null)}
                        className="cursor-pointer rounded-lg border border-pink-border px-2.5 py-1 font-semibold text-pink-text hover:border-pink-primary"
                      >
                        Giữ lại
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmingId(rental.id)}
                      className="cursor-pointer text-xs font-semibold text-rose-600 hover:underline"
                    >
                      Huỷ đơn thuê
                    </button>
                  )}
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

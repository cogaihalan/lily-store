"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  Loader2,
  Phone,
  User as UserIcon,
  X,
} from "lucide-react";
import { useSupabaseUser } from "@/hooks/use-supabase-user";
import { formatVND } from "@/lib/constants";
import { formatDateVN, quoteRental, rentalEndDate } from "@/lib/rental";
import { useCartStore } from "@/stores/use-cart-store";
import {
  type RentalCheckoutPayload,
  useUIStore,
} from "@/stores/use-ui-store";

const inputClass =
  "w-full rounded-xl border border-pink-border bg-white py-2.5 pr-3.5 pl-10 text-sm text-foreground placeholder:text-foreground/40 focus:border-pink-primary focus:outline-none";

function RentalCheckoutContent({ payload }: { payload: RentalCheckoutPayload }) {
  const router = useRouter();
  const closeDialog = useUIStore((s) => s.closeRentalCheckout);
  const openAuthModal = useUIStore((s) => s.openAuthModal);
  const removeCartItem = useCartStore((s) => s.removeItem);
  const { user, ready } = useSupabaseUser();

  const [name, setName] = useState<string | null>(null);
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDialog();
    };
    window.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [closeDialog]);

  const defaultName =
    (user?.user_metadata?.full_name as string | undefined) ??
    (user?.user_metadata?.name as string | undefined) ??
    user?.email?.split("@")[0] ??
    "";
  const nameValue = name ?? defaultName;

  const lines = payload.lines.map((line) => ({
    ...line,
    quote: quoteRental(line.pricePerDay, line.days),
    endDate: rentalEndDate(line.startDate, line.days),
  }));
  const total = lines.reduce((sum, l) => sum + l.quote.total, 0);

  const openLogin = () => {
    closeDialog();
    openAuthModal({
      tab: "login",
      nextPath: `${window.location.pathname}${window.location.search}`,
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!phone.trim()) {
      setError("Vui lòng nhập số điện thoại để cửa hàng liên hệ.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/rentals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: payload.lines.map((l) => ({
            productId: l.productId,
            startDate: l.startDate,
            days: l.days,
          })),
          contactName: nameValue.trim(),
          contactPhone: phone.trim(),
          note: note.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };

      if (res.status === 401) {
        setError("Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.");
        return;
      }
      if (!res.ok) {
        setError(data.error ?? "Không thể đặt thuê, vui lòng thử lại.");
        return;
      }

      if (payload.fromCart) {
        for (const line of payload.lines) {
          removeCartItem(`${line.productId}-rent`);
        }
      }
      setSuccess(true);
      // Refresh server data so product pages show the new "rented" status.
      router.refresh();
    } catch {
      setError("Lỗi kết nối, vui lòng thử lại sau.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) closeDialog();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Đặt thuê"
        className="relative max-h-full w-full max-w-lg overflow-y-auto rounded-3xl border border-pink-border bg-white p-6 shadow-2xl sm:p-7"
      >
        <button
          type="button"
          onClick={closeDialog}
          aria-label="Đóng"
          className="absolute top-4 right-4 cursor-pointer rounded-full p-1.5 text-foreground/50 transition-colors hover:bg-pink-soft hover:text-pink-primary"
        >
          <X className="h-4 w-4" />
        </button>

        {success ? (
          <div className="py-4 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
            <h2 className="mt-3 font-display text-xl font-bold text-foreground">
              Đã gửi yêu cầu thuê
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-foreground/70">
              Lily Store đã nhận {lines.length} món. Cửa hàng sẽ liên hệ qua số{" "}
              <span className="font-semibold">{phone}</span> để xác nhận lịch
              thuê và hướng dẫn nhận đồ.
            </p>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <Link
                href="/account/rentals"
                onClick={closeDialog}
                className="rounded-xl bg-pink-primary px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-pink-primary-hover"
              >
                Xem đơn thuê của tôi
              </Link>
              <button
                type="button"
                onClick={closeDialog}
                className="cursor-pointer rounded-xl border border-pink-border px-5 py-2.5 text-sm font-semibold text-pink-text transition-colors hover:border-pink-primary hover:text-pink-primary"
              >
                Tiếp tục xem đồ
              </button>
            </div>
          </div>
        ) : ready && !user ? (
          <div className="py-4 text-center">
            <h2 className="font-display text-xl font-bold text-foreground">
              Đăng nhập để thuê đồ
            </h2>
            <p className="mt-2 text-sm text-foreground/70">
              Bạn cần đăng nhập để Lily Store lưu lịch thuê và liên hệ với bạn.
            </p>
            <button
              type="button"
              onClick={openLogin}
              className="mt-5 cursor-pointer rounded-xl bg-pink-primary px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-pink-primary-hover"
            >
              Đăng nhập
            </button>
          </div>
        ) : (
          <>
            <h2 className="font-display text-xl font-bold text-foreground">
              Xác nhận đặt thuê
            </h2>
            <p className="mt-1 text-xs text-foreground/65">
              Kiểm tra lại lịch thuê và để lại số điện thoại để cửa hàng liên hệ.
            </p>

            <ul className="mt-4 space-y-2.5">
              {lines.map((line) => (
                <li
                  key={line.productId}
                  className="flex gap-3 rounded-xl border border-pink-border/70 bg-pink-surface/40 p-2.5"
                >
                  <div className="h-20 w-15 shrink-0 overflow-hidden rounded-lg border border-pink-border/60 bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={line.imageUrl}
                      alt={line.name}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-xs font-semibold text-foreground">
                      {line.name}
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-[11px] text-foreground/70">
                      <CalendarDays className="h-3 w-3 shrink-0" />
                      {line.days} ngày · {formatDateVN(line.startDate)}
                      {line.days > 1 && ` → ${formatDateVN(line.endDate)}`}
                    </p>
                    <p className="mt-1 text-sm font-bold text-pink-primary">
                      {formatVND(line.quote.total)}
                      {line.quote.discount > 0 && (
                        <span className="ml-1.5 text-[11px] font-semibold text-emerald-600">
                          (giảm {formatVND(line.quote.discount)})
                        </span>
                      )}
                    </p>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-3 flex items-center justify-between rounded-xl bg-pink-soft/60 px-3.5 py-2.5">
              <span className="text-sm font-medium text-pink-text">
                Tổng tiền thuê
              </span>
              <span className="text-lg font-bold text-pink-primary">
                {formatVND(total)}
              </span>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              <div className="relative">
                <UserIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-pink-text/50" />
                <input
                  type="text"
                  value={nameValue}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Họ và tên"
                  autoComplete="name"
                  maxLength={100}
                  className={inputClass}
                />
              </div>
              <div className="relative">
                <Phone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-pink-text/50" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Số điện thoại liên hệ"
                  autoComplete="tel"
                  inputMode="tel"
                  required
                  className={inputClass}
                />
              </div>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ghi chú (size, địa chỉ nhận đồ... nếu có)"
                rows={2}
                maxLength={500}
                className="w-full resize-none rounded-xl border border-pink-border bg-white px-3.5 py-2.5 text-sm text-foreground placeholder:text-foreground/40 focus:border-pink-primary focus:outline-none"
              />

              {error && (
                <p
                  role="alert"
                  className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting || !ready}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-pink-primary py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-pink-primary-hover disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Gửi yêu cầu thuê</span>
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export function RentalCheckoutDialog() {
  const payload = useUIStore((s) => s.rentalCheckout);
  if (!payload) return null;
  return <RentalCheckoutContent payload={payload} />;
}

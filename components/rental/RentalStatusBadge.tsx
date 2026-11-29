import { CalendarClock, CheckCircle2 } from "lucide-react";
import { formatDateVN, type ProductRentalStatus } from "@/lib/rental";

interface RentalStatusBadgeProps {
  status?: ProductRentalStatus;
  /** `compact` for cards / lists, `full` for the product page. */
  variant?: "compact" | "full";
}

/** "Chưa được thuê" / "Đang được thuê - thuê tiếp được từ ngày ..." */
export function RentalStatusBadge({
  status,
  variant = "compact",
}: RentalStatusBadgeProps) {
  if (!status) return null;

  if (variant === "compact") {
    return status.isRented ? (
      <p
        className="mt-1.5 flex items-center gap-1 text-[11px] font-semibold text-amber-700"
        title={`Đang được thuê. Có thể thuê tiếp từ ${formatDateVN(status.availableFrom)}`}
      >
        <CalendarClock className="h-3 w-3 shrink-0" />
        <span className="truncate">
          Đang được thuê · trống từ {formatDateVN(status.availableFrom)}
        </span>
      </p>
    ) : (
      <p className="mt-1.5 flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
        <CheckCircle2 className="h-3 w-3 shrink-0" />
        <span>Chưa được thuê</span>
      </p>
    );
  }

  // Upcoming bookings after the current block (or all of them when free now).
  const upcoming = status.bookedRanges.filter(
    (r) => r.endDate >= status.availableFrom || !status.isRented,
  );

  return (
    <div
      className={`rounded-xl border px-3 py-2.5 text-xs ${
        status.isRented
          ? "border-amber-200 bg-amber-50 text-amber-900"
          : "border-emerald-200 bg-emerald-50 text-emerald-900"
      }`}
    >
      <p className="flex items-center gap-1.5 font-bold">
        {status.isRented ? (
          <>
            <CalendarClock className="h-4 w-4 shrink-0" />
            <span>Sản phẩm đang được thuê</span>
          </>
        ) : (
          <>
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Chưa được thuê · Sẵn sàng cho thuê</span>
          </>
        )}
      </p>
      {status.isRented && (
        <p className="mt-1 leading-relaxed">
          Bạn có thể thuê tiếp từ ngày{" "}
          <span className="font-bold">{formatDateVN(status.availableFrom)}</span>
          .
        </p>
      )}
      {upcoming.length > 0 && (
        <p className="mt-1 leading-relaxed opacity-90">
          Lịch đã có người đặt:{" "}
          {upcoming
            .map((r) =>
              r.startDate === r.endDate
                ? formatDateVN(r.startDate)
                : `${formatDateVN(r.startDate)} – ${formatDateVN(r.endDate)}`,
            )
            .join(" · ")}
        </p>
      )}
    </div>
  );
}

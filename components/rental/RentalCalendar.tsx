"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  formatDateVN,
  getCalendarDayState,
  type ProductRentalStatus,
} from "@/lib/rental";

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"] as const;

interface YearMonth {
  year: number;
  month: number; // 0-indexed (0 = Jan, 11 = Dec)
}

function parseYearMonth(isoDate: string): YearMonth {
  const [y, m] = isoDate.split("-").map(Number);
  return { year: y, month: m - 1 };
}

function shiftMonth(ym: YearMonth, delta: number): YearMonth {
  const total = ym.year * 12 + ym.month + delta;
  return { year: Math.floor(total / 12), month: ((total % 12) + 12) % 12 };
}

function monthIndex(ym: YearMonth): number {
  return ym.year * 12 + ym.month;
}

function toIsoDate(year: number, month: number, day: number): string {
  const mm = String(month + 1).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

interface RentalCalendarProps {
  status: ProductRentalStatus;
  startDate: string;
  endDate: string;
  /** Called whenever the user picks a new start/end date on the calendar. */
  onSelectRange: (startDate: string, endDate: string) => void;
}

export function RentalCalendar({
  status,
  startDate,
  endDate,
  onSelectRange,
}: RentalCalendarProps) {
  const minMonth = useMemo(() => parseYearMonth(status.today), [status.today]);
  const maxMonth = useMemo(() => shiftMonth(minMonth, 12), [minMonth]);

  const [viewMonth, setViewMonth] = useState<YearMonth>(() =>
    parseYearMonth(startDate || status.availableFrom || status.today),
  );
  // Two-click range picker: null = next click starts a new range; string = waiting for end date.
  const [anchorDate, setAnchorDate] = useState<string | null>(null);

  const cells = useMemo(() => {
    const firstDayUtc = new Date(Date.UTC(viewMonth.year, viewMonth.month, 1));
    // Monday = 0 ... Sunday = 6
    const leadingBlanks = (firstDayUtc.getUTCDay() + 6) % 7;
    const daysInMonth = new Date(
      Date.UTC(viewMonth.year, viewMonth.month + 1, 0),
    ).getUTCDate();

    const list: Array<{ iso: string; day: number } | null> = [];
    for (let i = 0; i < leadingBlanks; i++) list.push(null);
    for (let day = 1; day <= daysInMonth; day++) {
      list.push({ iso: toIsoDate(viewMonth.year, viewMonth.month, day), day });
    }
    return list;
  }, [viewMonth.year, viewMonth.month]);

  const canGoPrev = monthIndex(viewMonth) > monthIndex(minMonth);
  const canGoNext = monthIndex(viewMonth) < monthIndex(maxMonth);

  const handleDayClick = (iso: string) => {
    if (!anchorDate) {
      setAnchorDate(iso);
      onSelectRange(iso, iso);
      return;
    }

    if (iso < anchorDate) {
      onSelectRange(iso, anchorDate);
    } else {
      onSelectRange(anchorDate, iso);
    }
    setAnchorDate(null);
  };

  return (
    <div className="rounded-2xl border border-pink-border/80 bg-pink-surface/35 p-3.5">
      {/* Month header */}
      <div className="mb-2.5 flex items-center justify-between">
        <button
          type="button"
          onClick={() => canGoPrev && setViewMonth((m) => shiftMonth(m, -1))}
          disabled={!canGoPrev}
          aria-label="Tháng trước"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-pink-border bg-white text-pink-text transition-colors hover:border-pink-primary hover:text-pink-primary disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <span className="text-sm font-bold text-foreground">
          Tháng {viewMonth.month + 1}, {viewMonth.year}
        </span>

        <button
          type="button"
          onClick={() => canGoNext && setViewMonth((m) => shiftMonth(m, 1))}
          disabled={!canGoNext}
          aria-label="Tháng sau"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-pink-border bg-white text-pink-text transition-colors hover:border-pink-primary hover:text-pink-primary disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <p className="mb-2 text-center text-[11px] font-medium text-pink-text/80">
        {anchorDate
          ? `Đã chọn ngày bắt đầu ${formatDateVN(anchorDate)} — bấm ngày kết thúc (hoặc bấm lại để thuê 1 ngày)`
          : "Bấm chọn ngày bắt đầu, sau đó bấm ngày kết thúc để chọn số ngày tuỳ ý"}
      </p>

      {/* Weekday headers */}
      <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-foreground/55">
        {WEEKDAYS.map((wd) => (
          <div key={wd} className="py-1">
            {wd}
          </div>
        ))}
      </div>

      {/* Days grid */}
      <div className="grid grid-cols-7 gap-1">
        {cells.map((cell, idx) => {
          if (!cell) {
            return <div key={`blank-${idx}`} className="h-9" />;
          }

          const state = getCalendarDayState(cell.iso, status);
          const isToday = cell.iso === status.today;
          const inSelectedRange =
            Boolean(startDate) &&
            Boolean(endDate) &&
            cell.iso >= startDate &&
            cell.iso <= endDate;
          const isRangeEdge = cell.iso === startDate || cell.iso === endDate;
          const disabled = state !== "available";

          let cellClass: string;
          let title: string;

          if (state === "wearing") {
            cellClass = `border-red-600 bg-red-500 text-white font-semibold cursor-not-allowed ${
              inSelectedRange ? "ring-2 ring-rose-800 ring-offset-1" : ""
            }`;
            title = `${formatDateVN(cell.iso)} · Đồ đang được đặt`;
          } else if (state === "booked") {
            cellClass = `border-orange-500 bg-orange-400 text-white font-semibold cursor-not-allowed ${
              inSelectedRange ? "ring-2 ring-rose-700 ring-offset-1" : ""
            }`;
            title = `${formatDateVN(cell.iso)} · Đã đặt trước`;
          } else if (state === "past") {
            cellClass =
              "border-transparent bg-slate-100/70 text-foreground/25 cursor-not-allowed";
            title = formatDateVN(cell.iso);
          } else if (inSelectedRange) {
            cellClass = isRangeEdge
              ? "border-pink-primary bg-pink-primary text-white font-bold shadow-2xs cursor-pointer"
              : "border-pink-primary/50 bg-pink-soft text-pink-primary font-semibold cursor-pointer hover:bg-pink-soft/80";
            title = `${formatDateVN(cell.iso)} · Ngày bạn chọn`;
          } else {
            cellClass =
              "border-pink-border/70 bg-white text-foreground cursor-pointer hover:border-pink-primary hover:bg-pink-surface";
            title = `${formatDateVN(cell.iso)} · Còn trống, bấm để chọn`;
          }

          return (
            <button
              key={cell.iso}
              type="button"
              disabled={disabled}
              onClick={() => handleDayClick(cell.iso)}
              title={title}
              aria-label={title}
              aria-pressed={inSelectedRange && state === "available"}
              className={`relative flex h-9 flex-col items-center justify-center rounded-lg border text-xs transition-all ${cellClass}`}
            >
              <span>{cell.day}</span>
              {isToday && (
                <span
                  aria-hidden="true"
                  className={`mt-0.5 h-1 w-1 rounded-full ${
                    state === "wearing" ||
                    state === "booked" ||
                    (inSelectedRange && isRangeEdge)
                      ? "bg-white"
                      : "bg-pink-primary"
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 border-t border-pink-border/60 pt-2.5 text-[11px] text-foreground/75">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-xs border border-red-600 bg-red-500" />
          Đồ đang được đặt
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-xs border border-orange-500 bg-orange-400" />
          Đã đặt trước
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-xs border border-pink-border bg-white" />
          Còn trống
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-xs border border-pink-primary bg-pink-primary" />
          Đang chọn
        </span>
      </div>
    </div>
  );
}

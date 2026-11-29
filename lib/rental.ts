/**
 * Shared (client + server) rental rules: pricing tiers, date helpers and
 * availability calculation. Pure functions only, no DB access.
 *
 * Dates are plain `YYYY-MM-DD` strings in Vietnam time so they compare
 * correctly as strings and never shift with the server / browser timezone.
 */

// ---------------------------------------------------------------------------
// Pricing
// ---------------------------------------------------------------------------

/**
 * Rental durations. `rentalPrice` on a product is the price PER DAY;
 * longer rentals get a flat discount on the total.
 */
export const RENTAL_DURATIONS = [
  { days: 1, discount: 0 },
  { days: 3, discount: 20_000 },
  { days: 7, discount: 50_000 },
] as const;

export type RentalDays = (typeof RENTAL_DURATIONS)[number]["days"];

export const DEFAULT_RENTAL_DAYS: RentalDays = 1;

/** How far ahead a rental can be booked. */
export const MAX_ADVANCE_BOOKING_DAYS = 365;

export function isRentalDays(value: unknown): value is RentalDays {
  return RENTAL_DURATIONS.some((d) => d.days === value);
}

export function getRentalDiscount(days: RentalDays): number {
  return RENTAL_DURATIONS.find((d) => d.days === days)?.discount ?? 0;
}

export interface RentalQuote {
  days: RentalDays;
  pricePerDay: number;
  subtotal: number;
  discount: number;
  total: number;
}

export function quoteRental(pricePerDay: number, days: RentalDays): RentalQuote {
  const discount = getRentalDiscount(days);
  const subtotal = pricePerDay * days;
  return {
    days,
    pricePerDay,
    subtotal,
    discount,
    total: Math.max(0, subtotal - discount),
  };
}

// ---------------------------------------------------------------------------
// Status
// ---------------------------------------------------------------------------

export type RentalStatus = "pending" | "confirmed" | "returned" | "cancelled";

/** Statuses that reserve the product for their date range. */
export const BLOCKING_RENTAL_STATUSES: RentalStatus[] = ["pending", "confirmed"];

export const RENTAL_STATUS_LABEL: Record<RentalStatus, string> = {
  pending: "Chờ cửa hàng xác nhận",
  confirmed: "Đã xác nhận",
  returned: "Đã hoàn trả",
  cancelled: "Đã huỷ",
};

/** Users can cancel pending bookings, or confirmed ones that haven't started. */
export function canCancelRental(
  status: RentalStatus,
  startDate: string,
  today: string,
): boolean {
  if (status === "pending") return true;
  if (status === "confirmed") return startDate > today;
  return false;
}

// ---------------------------------------------------------------------------
// Dates (YYYY-MM-DD, Vietnam time)
// ---------------------------------------------------------------------------

export const RENTAL_TIMEZONE = "Asia/Ho_Chi_Minh";

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = ISO_DATE_RE.exec(value);
  if (!match) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

/** Today's date in Vietnam. Call only on the server, after awaiting data. */
export function todayInVN(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: RENTAL_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function addDays(isoDate: string, amount: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

/** Last day of a rental (inclusive): 1 day -> same day, 3 days -> start + 2. */
export function rentalEndDate(startDate: string, days: RentalDays): string {
  return addDays(startDate, days - 1);
}

/** `2026-12-05` -> `05/12/2026` */
export function formatDateVN(isoDate: string): string {
  const match = ISO_DATE_RE.exec(isoDate);
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function rangesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string,
): boolean {
  return aStart <= bEnd && bStart <= aEnd;
}

// ---------------------------------------------------------------------------
// Availability
// ---------------------------------------------------------------------------

export interface BookedRange {
  startDate: string;
  endDate: string;
}

export interface ProductRentalStatus {
  /** True when an active booking covers today. */
  isRented: boolean;
  /** First day a new rental can start (today when the product is free). */
  availableFrom: string;
  /** Current + upcoming booked ranges, ascending by start date. */
  bookedRanges: BookedRange[];
}

/**
 * @param ranges blocking bookings that have not ended yet (endDate >= today)
 * @param today  today's date in Vietnam
 */
export function computeRentalStatus(
  ranges: BookedRange[],
  today: string,
): ProductRentalStatus {
  const bookedRanges = ranges
    .filter((r) => r.endDate >= today)
    .sort((a, b) =>
      a.startDate === b.startDate
        ? a.endDate.localeCompare(b.endDate)
        : a.startDate.localeCompare(b.startDate),
    );

  // Walk forward from today through back-to-back bookings.
  let cursor = today;
  for (;;) {
    const hit = bookedRanges.find(
      (r) => r.startDate <= cursor && cursor <= r.endDate,
    );
    if (!hit) break;
    cursor = addDays(hit.endDate, 1);
  }

  return {
    isRented: cursor !== today,
    availableFrom: cursor,
    bookedRanges,
  };
}

/** First booked range that collides with [startDate, endDate], if any. */
export function findConflict(
  ranges: BookedRange[],
  startDate: string,
  endDate: string,
): BookedRange | null {
  return (
    ranges.find((r) =>
      rangesOverlap(startDate, endDate, r.startDate, r.endDate),
    ) ?? null
  );
}

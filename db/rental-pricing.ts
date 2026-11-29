/**
 * Rescales rental prices into a friendly 150k - 200k range (price PER DAY).
 *
 * Products keep their relative order: the cheapest source price maps to 150k,
 * the most expensive to 200k, and everything else is spread by percentile rank
 * (so a handful of very expensive designer pieces don't squash the rest).
 */
export const MIN_RENTAL_PRICE = 150_000;
export const MAX_RENTAL_PRICE = 200_000;
const PRICE_STEP = 10_000;

function roundToStep(value: number): number {
  return Math.round(value / PRICE_STEP) * PRICE_STEP;
}

interface PriceSource {
  id: number;
  rentalPrice?: number | null;
  originalRentalPrice?: number | null;
}

export interface AdjustedRentalPrice {
  rentalPrice: number;
  originalRentalPrice: number | null;
}

export function buildAdjustedRentalPrices(
  items: PriceSource[],
): Map<number, AdjustedRentalPrice> {
  const result = new Map<number, AdjustedRentalPrice>();
  const n = items.length;
  if (n === 0) return result;

  const sortedPrices = items
    .map((p) => p.rentalPrice ?? 0)
    .sort((a, b) => a - b);

  // First index and count of every distinct price, for mid-rank percentiles.
  const firstIndex = new Map<number, number>();
  const counts = new Map<number, number>();
  sortedPrices.forEach((price, index) => {
    if (!firstIndex.has(price)) firstIndex.set(price, index);
    counts.set(price, (counts.get(price) ?? 0) + 1);
  });

  for (const item of items) {
    const source = item.rentalPrice ?? 0;
    const below = firstIndex.get(source) ?? 0;
    const equal = counts.get(source) ?? 1;
    const percentile = n > 1 ? (below + (equal - 1) / 2) / (n - 1) : 0;

    const rentalPrice = roundToStep(
      MIN_RENTAL_PRICE + percentile * (MAX_RENTAL_PRICE - MIN_RENTAL_PRICE),
    );

    // Keep the "was / now" ratio for items that had a struck-through price.
    let originalRentalPrice: number | null = null;
    if (item.originalRentalPrice && source > 0) {
      const ratio = item.originalRentalPrice / source;
      originalRentalPrice = Math.max(rentalPrice, roundToStep(rentalPrice * ratio));
    }

    result.set(item.id, { rentalPrice, originalRentalPrice });
  }

  return result;
}

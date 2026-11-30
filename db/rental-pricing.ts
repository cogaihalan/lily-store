/**
 * Rescales product prices so that:
 * - `rentalPrice` stays in 150k - 200k / day (10k steps).
 * - `originalPrice`, `salePrice`, and `depositPrice` sit in 800k - 1,800k
 *   (50k steps), so `rentalPrice` is strictly 10% - 20% of them
 *   (specifically 11.1% - 18.75%).
 *
 * Products keep their relative order by percentile rank.
 */
export const MIN_RENTAL_PRICE = 150_000;
export const MAX_RENTAL_PRICE = 200_000;
export const MIN_ORIGINAL_PRICE = 800_000;
export const MAX_ORIGINAL_PRICE = 1_800_000;

const RENTAL_STEP = 10_000;
const RETAIL_STEP = 50_000;

function roundToStep(value: number, step: number): number {
  return Math.round(value / step) * step;
}

interface PriceSource {
  id: number;
  rentalPrice?: number | null;
  originalRentalPrice?: number | null;
  originalPrice?: number | null;
  salePrice?: number | null;
  depositPrice?: number | null;
}

export interface AdjustedProductPrices {
  rentalPrice: number;
  originalRentalPrice: number | null;
  originalPrice: number;
  salePrice: number;
  depositPrice: number;
}

export function buildAdjustedRentalPrices(
  items: PriceSource[],
): Map<number, AdjustedProductPrices> {
  const result = new Map<number, AdjustedProductPrices>();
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
      RENTAL_STEP,
    );

    // Retail & deposit sit at ~5.3x - 9x of rentalPrice (rental is 11.1% - 18.75%).
    const retailPrice = roundToStep(
      MIN_ORIGINAL_PRICE +
        percentile * (MAX_ORIGINAL_PRICE - MIN_ORIGINAL_PRICE),
      RETAIL_STEP,
    );

    const originalPrice = retailPrice;
    const salePrice = retailPrice;
    const depositPrice = retailPrice;

    // Keep the "was / now" ratio for items that had a struck-through rental price.
    let originalRentalPrice: number | null = null;
    if (item.originalRentalPrice && source > 0) {
      const discountRatio = item.originalRentalPrice / source;
      originalRentalPrice = Math.max(
        rentalPrice,
        roundToStep(rentalPrice * discountRatio, RENTAL_STEP),
      );
    }

    result.set(item.id, {
      rentalPrice,
      originalRentalPrice,
      originalPrice,
      salePrice,
      depositPrice,
    });
  }

  return result;
}

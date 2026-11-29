import { and, desc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { products, rentals } from "@/db/schema";
import {
  BLOCKING_RENTAL_STATUSES,
  MAX_ADVANCE_BOOKING_DAYS,
  addDays,
  canCancelRental,
  computeRentalStatus,
  formatDateVN,
  quoteRental,
  rentalEndDate,
  todayInVN,
  type BookedRange,
  type ProductRentalStatus,
  type RentalDays,
  type RentalStatus,
} from "@/lib/rental";
import type { Product } from "@/types/store";

/** `endDate >= today` evaluated in Vietnam time inside Postgres. */
const notEndedYet = sql`${rentals.endDate} >= (now() at time zone 'Asia/Ho_Chi_Minh')::date`;

// ---------------------------------------------------------------------------
// Availability
// ---------------------------------------------------------------------------

async function getBlockingRanges(
  productIds: number[],
): Promise<Map<number, BookedRange[]>> {
  const byProduct = new Map<number, BookedRange[]>();
  if (productIds.length === 0) return byProduct;

  const rows = await db
    .select({
      productId: rentals.productId,
      startDate: rentals.startDate,
      endDate: rentals.endDate,
    })
    .from(rentals)
    .where(
      and(
        inArray(rentals.productId, productIds),
        inArray(rentals.status, BLOCKING_RENTAL_STATUSES),
        notEndedYet,
      ),
    );

  for (const row of rows) {
    const list = byProduct.get(row.productId) ?? [];
    list.push({ startDate: row.startDate, endDate: row.endDate });
    byProduct.set(row.productId, list);
  }
  return byProduct;
}

/** Adds `rental` (rented now / available from) to each product. */
export async function attachRentalStatus<T extends Product>(
  items: T[],
): Promise<T[]> {
  if (items.length === 0) return items;
  const ids = Array.from(new Set(items.map((item) => item.id)));
  const byProduct = await getBlockingRanges(ids);
  // Read the clock only after the query so this stays valid under cacheComponents.
  const today = todayInVN();
  return items.map((item) => ({
    ...item,
    rental: computeRentalStatus(byProduct.get(item.id) ?? [], today),
  }));
}

export async function getProductRentalStatus(
  productId: number,
): Promise<ProductRentalStatus> {
  const byProduct = await getBlockingRanges([productId]);
  const today = todayInVN();
  return computeRentalStatus(byProduct.get(productId) ?? [], today);
}

// ---------------------------------------------------------------------------
// Bookings
// ---------------------------------------------------------------------------

export class RentalBookingError extends Error {
  constructor(
    message: string,
    /** HTTP status the API should respond with. */
    public readonly httpStatus: number,
    public readonly productId?: number,
  ) {
    super(message);
    this.name = "RentalBookingError";
  }
}

export interface RentalRequestItem {
  productId: number;
  startDate: string;
  days: RentalDays;
}

export interface RentalContact {
  name: string;
  phone: string;
  note: string | null;
}

export interface RentalDto {
  id: number;
  productId: number;
  productName: string;
  productCode: string;
  productImageUrl: string;
  startDate: string;
  endDate: string;
  days: number;
  pricePerDay: number;
  discount: number;
  totalPrice: number;
  depositPrice: number | null;
  status: RentalStatus;
  contactName: string;
  contactPhone: string;
  note: string | null;
  createdAt: string;
  canCancel: boolean;
}

function toRentalDto(
  row: typeof rentals.$inferSelect,
  product: { name: string; productCode: string; primaryImageUrl: string },
  today: string,
): RentalDto {
  const status = row.status as RentalStatus;
  return {
    id: row.id,
    productId: row.productId,
    productName: product.name,
    productCode: product.productCode,
    productImageUrl: product.primaryImageUrl,
    startDate: row.startDate,
    endDate: row.endDate,
    days: row.days,
    pricePerDay: row.pricePerDay,
    discount: row.discount,
    totalPrice: row.totalPrice,
    depositPrice: row.depositPrice,
    status,
    contactName: row.contactName,
    contactPhone: row.contactPhone,
    note: row.note,
    createdAt: row.createdAt.toISOString(),
    canCancel: canCancelRental(status, row.startDate, today),
  };
}

/**
 * Books all items in one transaction (all or nothing). Prices come from the
 * DB, and each product row is locked so two users can't grab the same dates.
 */
export async function createRentals(
  userId: string,
  items: RentalRequestItem[],
  contact: RentalContact,
): Promise<RentalDto[]> {
  // Stable lock order avoids deadlocks between concurrent multi-item orders.
  const ordered = [...items].sort((a, b) => a.productId - b.productId);

  return db.transaction(async (tx) => {
    const created: RentalDto[] = [];

    for (const item of ordered) {
      const [product] = await tx
        .select()
        .from(products)
        .where(eq(products.id, item.productId))
        .for("update")
        .limit(1);

      if (!product) {
        throw new RentalBookingError(
          "Không tìm thấy sản phẩm.",
          404,
          item.productId,
        );
      }
      if (!product.canBeRented) {
        throw new RentalBookingError(
          `"${product.name}" hiện không cho thuê.`,
          400,
          item.productId,
        );
      }
      if (product.isComing) {
        throw new RentalBookingError(
          `"${product.name}" sắp về hàng, chưa thể đặt thuê.`,
          400,
          item.productId,
        );
      }

      const today = todayInVN();
      if (item.startDate < today) {
        throw new RentalBookingError(
          "Ngày bắt đầu thuê không được ở trong quá khứ.",
          400,
          item.productId,
        );
      }
      if (item.startDate > addDays(today, MAX_ADVANCE_BOOKING_DAYS)) {
        throw new RentalBookingError(
          `Chỉ nhận đặt thuê trước tối đa ${MAX_ADVANCE_BOOKING_DAYS} ngày.`,
          400,
          item.productId,
        );
      }

      const endDate = rentalEndDate(item.startDate, item.days);

      const [conflict] = await tx
        .select({ startDate: rentals.startDate, endDate: rentals.endDate })
        .from(rentals)
        .where(
          and(
            eq(rentals.productId, item.productId),
            inArray(rentals.status, BLOCKING_RENTAL_STATUSES),
            lte(rentals.startDate, endDate),
            gte(rentals.endDate, item.startDate),
          ),
        )
        .limit(1);

      if (conflict) {
        throw new RentalBookingError(
          `"${product.name}" đã có lịch thuê từ ${formatDateVN(conflict.startDate)} đến ${formatDateVN(conflict.endDate)}. Vui lòng chọn ngày khác.`,
          409,
          item.productId,
        );
      }

      const quote = quoteRental(product.rentalPrice, item.days);
      const [row] = await tx
        .insert(rentals)
        .values({
          userId,
          productId: item.productId,
          startDate: item.startDate,
          endDate,
          days: item.days,
          pricePerDay: quote.pricePerDay,
          discount: quote.discount,
          totalPrice: quote.total,
          depositPrice: product.depositPrice,
          status: "pending",
          contactName: contact.name,
          contactPhone: contact.phone,
          note: contact.note,
        })
        .returning();

      created.push(toRentalDto(row, product, today));
    }

    return created;
  });
}

export async function getUserRentals(userId: string): Promise<RentalDto[]> {
  const rows = await db
    .select({
      rental: rentals,
      product: {
        name: products.name,
        productCode: products.productCode,
        primaryImageUrl: products.primaryImageUrl,
      },
    })
    .from(rentals)
    .innerJoin(products, eq(rentals.productId, products.id))
    .where(eq(rentals.userId, userId))
    .orderBy(desc(rentals.createdAt), desc(rentals.id));

  const today = todayInVN();
  return rows.map((r) => toRentalDto(r.rental, r.product, today));
}

export async function cancelUserRental(
  userId: string,
  rentalId: number,
): Promise<void> {
  const [row] = await db
    .select()
    .from(rentals)
    .where(and(eq(rentals.id, rentalId), eq(rentals.userId, userId)))
    .limit(1);

  if (!row) {
    throw new RentalBookingError("Không tìm thấy đơn thuê.", 404);
  }

  const today = todayInVN();
  if (!canCancelRental(row.status as RentalStatus, row.startDate, today)) {
    throw new RentalBookingError(
      "Đơn thuê này không thể huỷ. Vui lòng liên hệ cửa hàng qua Instagram.",
      400,
    );
  }

  await db
    .update(rentals)
    .set({ status: "cancelled", updatedAt: sql`now()` })
    .where(and(eq(rentals.id, rentalId), eq(rentals.userId, userId)));
}

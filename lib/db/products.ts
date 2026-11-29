import { and, desc, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import {
  attributeGroups,
  attributeValues,
  brands,
  categories,
  products,
  reviews,
  users,
} from "@/db/schema";
import { buildDescendantMap } from "@/lib/category-tree";
import { ITEMS_PER_PAGE } from "@/lib/constants";
import { attachRentalStatus } from "@/lib/db/rentals";
import type {
  PLPFilterState,
  PaginatedProductsResult,
  Product,
} from "@/types/store";

export function toProductDto(row: typeof products.$inferSelect): Product {
  return {
    id: row.id,
    productCode: row.productCode,
    attributeSets: row.attributeSets ?? [],
    name: row.name,
    categoryId: row.categoryId,
    categoryIds: row.categoryIds ?? [],
    brandId: row.brandId ?? undefined,
    madeIn: row.madeIn ?? undefined,
    salePrice: row.salePrice ?? undefined,
    canBeRented: row.canBeRented,
    allowToPurchasing: row.allowToPurchasing,
    originalPrice: row.originalPrice ?? undefined,
    rentalPrice: row.rentalPrice,
    originalRentalPrice: row.originalRentalPrice ?? undefined,
    depositPrice: row.depositPrice ?? undefined,
    primaryImageUrl: row.primaryImageUrl,
    imageUrls: row.imageUrls ?? [],
    isComing: row.isComing,
    isHot: row.isHot,
    moreInfo: row.moreInfo ?? undefined,
    moreInfoOutside: row.moreInfoOutside ?? undefined,
    description: row.description ?? undefined,
  };
}

export async function queryProductsFromDb(
  filters: PLPFilterState,
): Promise<PaginatedProductsResult> {
  const conditions: SQL[] = [];

  // 1. Category filter (expand selected categories to include all descendants)
  if (filters.categories.length > 0) {
    const allCats = await db
      .select({
        id: categories.id,
        code: categories.code,
        name: categories.name,
        parentId: categories.parentId,
        path: categories.path,
      })
      .from(categories);

    const descendantMap = buildDescendantMap(
      allCats.map((c) => ({
        ...c,
        parentId: c.parentId ?? undefined,
      })),
    );

    const expandedIds = new Set<number>();
    for (const catId of filters.categories) {
      const descendants = descendantMap.get(catId);
      if (descendants) {
        for (const id of descendants) expandedIds.add(id);
      } else {
        expandedIds.add(catId);
      }
    }

    const idList = Array.from(expandedIds);
    const pgIntArray = sql`ARRAY[${sql.join(
      idList.map((id) => sql`${id}`),
      sql`, `,
    )}]::int[]`;

    const catCond = or(
      inArray(products.categoryId, idList),
      sql`${products.categoryIds} && ${pgIntArray}`,
    );
    if (catCond) conditions.push(catCond);
  }

  // 2. Brand filter
  if (filters.brands.length > 0) {
    conditions.push(inArray(products.brandId, filters.brands));
  }

  // 3. Attribute groups filter (AND across groups, OR within a group)
  const attrGroupsList = Object.values(filters.attrs).filter(
    (vals) => vals.length > 0,
  );
  for (const valIds of attrGroupsList) {
    const pgIntArray = sql`ARRAY[${sql.join(
      valIds.map((id) => sql`${id}`),
      sql`, `,
    )}]::int[]`;
    conditions.push(sql`${products.attributeSets} && ${pgIntArray}`);
  }

  // 4. Search query (name or product_code)
  if (filters.q) {
    const pattern = `%${filters.q}%`;
    const searchCond = or(
      ilike(products.name, pattern),
      ilike(products.productCode, pattern),
    );
    if (searchCond) conditions.push(searchCond);
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  // Count total matching rows
  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(products)
    .where(whereClause);

  const total = countRow?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / ITEMS_PER_PAGE));
  const currentPage = Math.min(Math.max(1, filters.page), totalPages);
  const offset = (currentPage - 1) * ITEMS_PER_PAGE;

  // Sort order
  const orderBy = (() => {
    switch (filters.sort) {
      case "bestseller":
        return [desc(products.isHot), desc(products.id)];
      case "price-asc":
        return [products.rentalPrice, desc(products.id)];
      case "price-desc":
        return [desc(products.rentalPrice), desc(products.id)];
      case "newest":
      default:
        return [desc(products.id)];
    }
  })();

  const rows = await db
    .select()
    .from(products)
    .where(whereClause)
    .orderBy(...orderBy)
    .limit(ITEMS_PER_PAGE)
    .offset(offset);

  return {
    items: await attachRentalStatus(rows.map(toProductDto)),
    total,
    totalPages,
    currentPage,
  };
}

export interface ProductReviewItem {
  id: number;
  productId: number;
  rating: number;
  comment: string;
  rentalFeedback: string | null;
  createdAt: string;
  user: {
    id: string;
    name: string | null;
    avatarUrl: string | null;
  };
}

export interface ProductDetailData {
  product: Product & {
    washingInstructions?: string;
    brandSizeChartImageUrl?: string;
  };
  brand: { id: number; name: string } | null;
  category: { id: number; name: string } | null;
  attributes: Array<{
    groupName: string;
    values: string[];
  }>;
  reviews: ProductReviewItem[];
  averageRating: number;
  reviewCount: number;
  relatedProducts: Product[];
}

export async function getProductReviews(
  productId: number,
): Promise<ProductReviewItem[]> {
  const rows = await db
    .select({
      id: reviews.id,
      productId: reviews.productId,
      rating: reviews.rating,
      comment: reviews.comment,
      rentalFeedback: reviews.rentalFeedback,
      createdAt: reviews.createdAt,
      userId: users.id,
      userName: users.name,
      userAvatarUrl: users.avatarUrl,
    })
    .from(reviews)
    .innerJoin(users, eq(reviews.userId, users.id))
    .where(eq(reviews.productId, productId))
    .orderBy(desc(reviews.createdAt));

  return rows.map((r) => ({
    id: r.id,
    productId: r.productId,
    rating: r.rating,
    comment: r.comment,
    rentalFeedback: r.rentalFeedback,
    createdAt: r.createdAt.toISOString(),
    user: {
      id: r.userId,
      name: r.userName,
      avatarUrl: r.userAvatarUrl,
    },
  }));
}

export async function getProductDetailById(
  productId: number,
): Promise<ProductDetailData | null> {
  const [row] = await db
    .select()
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);

  if (!row) return null;

  const [brandRow, categoryRow, attrRows, reviewList, relatedRows] =
    await Promise.all([
      row.brandId
        ? db
            .select({ id: brands.id, name: brands.name })
            .from(brands)
            .where(eq(brands.id, row.brandId))
            .limit(1)
            .then((r) => r[0] ?? null)
        : Promise.resolve(null),
      db
        .select({ id: categories.id, name: categories.name })
        .from(categories)
        .where(eq(categories.id, row.categoryId))
        .limit(1)
        .then((r) => r[0] ?? null),
      row.attributeSets && row.attributeSets.length > 0
        ? db
            .select({
              groupName: attributeGroups.name,
              valueName: attributeValues.name,
              valueRaw: attributeValues.value,
            })
            .from(attributeValues)
            .innerJoin(
              attributeGroups,
              eq(attributeValues.attributeId, attributeGroups.id),
            )
            .where(inArray(attributeValues.id, row.attributeSets))
        : Promise.resolve([]),
      getProductReviews(productId),
      db
        .select()
        .from(products)
        .where(
          and(
            eq(products.categoryId, row.categoryId),
            sql`${products.id} <> ${productId}`,
          ),
        )
        .orderBy(desc(products.isHot), desc(products.id))
        .limit(4),
    ]);

  const attrMap = new Map<string, string[]>();
  for (const a of attrRows) {
    const label = a.valueName?.trim() || a.valueRaw;
    if (!label) continue;
    const list = attrMap.get(a.groupName) ?? [];
    if (!list.includes(label)) list.push(label);
    attrMap.set(a.groupName, list);
  }

  const reviewCount = reviewList.length;
  const averageRating =
    reviewCount > 0
      ? Number(
          (
            reviewList.reduce((sum, r) => sum + r.rating, 0) / reviewCount
          ).toFixed(1),
        )
      : 0;

  // Main product + related products share one availability query.
  const [mainWithRental, ...relatedWithRental] = await attachRentalStatus([
    toProductDto(row),
    ...relatedRows.map(toProductDto),
  ]);

  return {
    product: {
      ...mainWithRental,
      washingInstructions: row.washingInstructions ?? undefined,
      brandSizeChartImageUrl: row.brandSizeChartImageUrl ?? undefined,
    },
    brand: brandRow,
    category: categoryRow,
    attributes: Array.from(attrMap.entries()).map(([groupName, values]) => ({
      groupName,
      values,
    })),
    reviews: reviewList,
    averageRating,
    reviewCount,
    relatedProducts: relatedWithRental,
  };
}

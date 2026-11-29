import { asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { occasions, outfits } from "@/db/schema";
import { toProductDto } from "@/lib/db/products";
import { attachRentalStatus } from "@/lib/db/rentals";
import type { Product } from "@/types/store";

export interface OccasionSummary {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  icon: string | null;
  coverImageUrl: string | null;
  outfitCount: number;
}

export interface OutfitItemDto {
  id: number;
  role: string;
  product: Product;
}

export interface OutfitDto {
  id: number;
  title: string;
  description: string | null;
  mannequinImageUrl: string | null;
  stylingTips: string[];
  styleTag: string | null;
  season: string | null;
  items: OutfitItemDto[];
  totalRentalPrice: number;
}

export async function getOccasionsWithOutfits(): Promise<OccasionSummary[]> {
  return db
    .select({
      id: occasions.id,
      slug: occasions.slug,
      name: occasions.name,
      description: occasions.description,
      icon: occasions.icon,
      coverImageUrl: occasions.coverImageUrl,
      outfitCount: sql<number>`count(${outfits.id})::int`,
    })
    .from(occasions)
    .innerJoin(
      outfits,
      sql`${outfits.occasionId} = ${occasions.id} and ${outfits.isPublished} = true`
    )
    .groupBy(occasions.id)
    .orderBy(asc(occasions.sortOrder), asc(occasions.id));
}

export async function getOccasionBySlug(slug: string) {
  const [row] = await db
    .select()
    .from(occasions)
    .where(eq(occasions.slug, slug))
    .limit(1);
  return row ?? null;
}

export async function getOutfitsByOccasionId(
  occasionId: number
): Promise<OutfitDto[]> {
  const rows = await db.query.outfits.findMany({
    where: (o, { and, eq: equals }) =>
      and(equals(o.occasionId, occasionId), equals(o.isPublished, true)),
    orderBy: (o, { asc: ascending }) => [ascending(o.id)],
    with: {
      items: {
        orderBy: (i, { asc: ascending }) => [ascending(i.sortOrder)],
        with: { product: true },
      },
    },
  });

  // One availability query for every product across all outfits.
  const allProducts = await attachRentalStatus(
    rows.flatMap((outfit) => outfit.items.map((i) => toProductDto(i.product))),
  );
  const productById = new Map(allProducts.map((p) => [p.id, p]));

  return rows.map((outfit) => {
    const items: OutfitItemDto[] = outfit.items.map((item) => ({
      id: item.id,
      role: item.role,
      product: productById.get(item.product.id) ?? toProductDto(item.product),
    }));

    return {
      id: outfit.id,
      title: outfit.title,
      description: outfit.description,
      mannequinImageUrl: outfit.mannequinImageUrl,
      stylingTips: (outfit.stylingTips ?? "")
        .split("\n")
        .map((line) => line.replace(/^[•\-\s]+/, "").trim())
        .filter(Boolean),
      styleTag: outfit.styleTag,
      season: outfit.season,
      items,
      totalRentalPrice: items.reduce((sum, i) => sum + i.product.rentalPrice, 0),
    };
  });
}

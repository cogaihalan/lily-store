import "dotenv/config";
import { readFileSync } from "node:fs";
import path from "node:path";
import { sql } from "drizzle-orm";
import { db, pgClient } from "./index";
import {
  attributeGroups,
  attributeValues,
  brands,
  categories,
  occasions,
  products,
} from "./schema";
import type { MenuFilterData, Product } from "@/types/store";

interface RawProduct extends Product {
  costPrice?: number;
  washingInstructions?: string;
  brandSizeChartImageUrl?: string;
}

interface RawProductsFile {
  total: number;
  items: RawProduct[];
}

function readJson<T>(relativePath: string): T {
  const fullPath = path.resolve(process.cwd(), relativePath);
  return JSON.parse(readFileSync(fullPath, "utf-8")) as T;
}

function chunk<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

/** Sort categories so every parent is inserted before its children. */
function sortCategoriesTopologically(
  items: MenuFilterData["categories"],
): MenuFilterData["categories"] {
  const byId = new Map(items.map((c) => [c.id, c]));
  const visited = new Set<number>();
  const result: MenuFilterData["categories"] = [];

  function visit(cat: MenuFilterData["categories"][number]) {
    if (visited.has(cat.id)) return;
    if (cat.parentId && byId.has(cat.parentId)) {
      visit(byId.get(cat.parentId)!);
    }
    visited.add(cat.id);
    result.push(cat);
  }

  for (const cat of items) {
    visit(cat);
  }

  return result;
}

const DEFAULT_OCCASIONS = [
  {
    slug: "di-tiec-cuoi",
    name: "Đi tiệc cưới",
    description: "Đầm dạ hội, đầm midi thanh lịch và sang trọng cho tiệc cưới.",
    icon: "sparkles",
    sortOrder: 1,
  },
  {
    slug: "di-bien-du-lich",
    name: "Đi biển / Du lịch",
    description: "Đầm maxi bay bổng, chất liệu thoáng mát, lên hình nổi bật.",
    icon: "sun",
    sortOrder: 2,
  },
  {
    slug: "hen-ho-cafe",
    name: "Hẹn hò / Cafe",
    description: "Set đồ nữ tính, nhẹ nhàng, trẻ trung cho buổi hẹn cuối tuần.",
    icon: "coffee",
    sortOrder: 3,
  },
  {
    slug: "su-kien-gala",
    name: "Sự kiện / Gala",
    description:
      "Thiết kế nổi bật, tôn dáng cho tiệc tối và sự kiện quan trọng.",
    icon: "crown",
    sortOrder: 4,
  },
  {
    slug: "cong-so-gap-doi-tac",
    name: "Công sở / Gặp đối tác",
    description: "Thanh lịch, chỉn chu nhưng vẫn tinh tế và hiện đại.",
    icon: "briefcase",
    sortOrder: 5,
  },
  {
    slug: "chup-anh-ky-yeu",
    name: "Chụp ảnh / Kỷ yếu",
    description: "Áo dài, sườn xám và trang phục thiết kế ăn ảnh.",
    icon: "camera",
    sortOrder: 6,
  },
];

async function seed() {
  console.log("Reading JSON data files...");
  const menuFilter = readJson<MenuFilterData>("data/menu-filter.json");
  const productsFile = readJson<RawProductsFile>("data/products-data.json");

  // 1. Seed Categories (parents before children)
  const orderedCategories = sortCategoriesTopologically(menuFilter.categories);
  console.log(`Seeding ${orderedCategories.length} categories...`);
  for (const batch of chunk(orderedCategories, 50)) {
    await db
      .insert(categories)
      .values(
        batch.map((c) => ({
          id: c.id,
          code: c.code.trim(),
          name: c.name.trim(),
          parentId: c.parentId ?? null,
          path: c.path,
          logoUrl: c.logoUrl ?? null,
          description: c.description ?? null,
          order: c.order ?? null,
          link: c.link ?? null,
        })),
      )
      .onConflictDoUpdate({
        target: categories.id,
        set: {
          code: sql`excluded.code`,
          name: sql`excluded.name`,
          parentId: sql`excluded.parent_id`,
          path: sql`excluded.path`,
          logoUrl: sql`excluded.logo_url`,
          description: sql`excluded.description`,
          order: sql`excluded."order"`,
          link: sql`excluded.link`,
        },
      });
  }

  // 2. Seed Brands
  console.log(`Seeding ${menuFilter.brands.length} brands...`);
  for (const batch of chunk(menuFilter.brands, 50)) {
    await db
      .insert(brands)
      .values(
        batch.map((b) => ({
          id: b.id,
          name: b.name.trim(),
          description: b.description ?? null,
          logo: b.logo ?? null,
          isEnabled: b.isEnabled ?? true,
          link: b.link ?? null,
        })),
      )
      .onConflictDoUpdate({
        target: brands.id,
        set: {
          name: sql`excluded.name`,
          description: sql`excluded.description`,
          logo: sql`excluded.logo`,
          isEnabled: sql`excluded.is_enabled`,
          link: sql`excluded.link`,
        },
      });
  }

  // 3. Seed Attribute Groups & Values
  console.log(`Seeding ${menuFilter.attributes.length} attribute groups...`);
  await db
    .insert(attributeGroups)
    .values(
      menuFilter.attributes.map((g) => ({
        id: g.id,
        code: g.code.trim(),
        name: g.name.trim(),
        valueType: g.valueType,
        displayType: g.displayType,
        isSystem: g.isSystem ?? false,
        isEnabled: g.isEnabled ?? true,
      })),
    )
    .onConflictDoUpdate({
      target: attributeGroups.id,
      set: {
        code: sql`excluded.code`,
        name: sql`excluded.name`,
        valueType: sql`excluded.value_type`,
        displayType: sql`excluded.display_type`,
        isSystem: sql`excluded.is_system`,
        isEnabled: sql`excluded.is_enabled`,
      },
    });

  const allAttrValues = menuFilter.attributes.flatMap((g) =>
    (g.values ?? []).map((v) => ({
      id: v.id,
      attributeId: g.id,
      type: v.type,
      value: v.value,
      name: v.name?.trim() || null,
      imageUrl: v.imageUrl ?? null,
      attributeValueOrder: v.attributeValueOrder ?? null,
    })),
  );
  console.log(`Seeding ${allAttrValues.length} attribute values...`);
  for (const batch of chunk(allAttrValues, 100)) {
    await db
      .insert(attributeValues)
      .values(batch)
      .onConflictDoUpdate({
        target: attributeValues.id,
        set: {
          attributeId: sql`excluded.attribute_id`,
          type: sql`excluded.type`,
          value: sql`excluded.value`,
          name: sql`excluded.name`,
          imageUrl: sql`excluded.image_url`,
          attributeValueOrder: sql`excluded.attribute_value_order`,
        },
      });
  }

  // 4. Seed Products (deduplicate by id first)
  const uniqueProductsMap = new Map<number, RawProduct>();
  for (const item of productsFile.items) {
    uniqueProductsMap.set(item.id, item);
  }
  const uniqueProducts = Array.from(uniqueProductsMap.values());
  console.log(
    `Seeding ${uniqueProducts.length} unique products (from ${productsFile.items.length} raw items)...`,
  );

  for (const batch of chunk(uniqueProducts, 100)) {
    await db
      .insert(products)
      .values(
        batch.map((p) => ({
          id: p.id,
          productCode: p.productCode.trim(),
          name: p.name.trim(),
          categoryId: p.categoryId,
          categoryIds: p.categoryIds ?? [],
          brandId: p.brandId ?? null,
          attributeSets: p.attributeSets ?? [],
          madeIn: p.madeIn?.trim() || null,
          salePrice: p.salePrice ?? null,
          originalPrice: p.originalPrice ?? null,
          rentalPrice: p.rentalPrice ?? 0,
          originalRentalPrice: p.originalRentalPrice ?? null,
          depositPrice: p.depositPrice ?? null,
          costPrice: p.costPrice ?? null,
          canBeRented: p.canBeRented ?? true,
          allowToPurchasing: p.allowToPurchasing ?? false,
          primaryImageUrl: p.primaryImageUrl,
          imageUrls: p.imageUrls ?? [],
          isComing: p.isComing ?? false,
          isHot: p.isHot ?? false,
          moreInfo: p.moreInfo?.trim() || null,
          moreInfoOutside: p.moreInfoOutside?.trim() || null,
          description: p.description?.trim() || null,
          washingInstructions: p.washingInstructions?.trim() || null,
          brandSizeChartImageUrl: p.brandSizeChartImageUrl?.trim() || null,
        })),
      )
      .onConflictDoUpdate({
        target: products.id,
        set: {
          productCode: sql`excluded.product_code`,
          name: sql`excluded.name`,
          categoryId: sql`excluded.category_id`,
          categoryIds: sql`excluded.category_ids`,
          brandId: sql`excluded.brand_id`,
          attributeSets: sql`excluded.attribute_sets`,
          madeIn: sql`excluded.made_in`,
          salePrice: sql`excluded.sale_price`,
          originalPrice: sql`excluded.original_price`,
          rentalPrice: sql`excluded.rental_price`,
          originalRentalPrice: sql`excluded.original_rental_price`,
          depositPrice: sql`excluded.deposit_price`,
          costPrice: sql`excluded.cost_price`,
          canBeRented: sql`excluded.can_be_rented`,
          allowToPurchasing: sql`excluded.allow_to_purchasing`,
          primaryImageUrl: sql`excluded.primary_image_url`,
          imageUrls: sql`excluded.image_urls`,
          isComing: sql`excluded.is_coming`,
          isHot: sql`excluded.is_hot`,
          moreInfo: sql`excluded.more_info`,
          moreInfoOutside: sql`excluded.more_info_outside`,
          description: sql`excluded.description`,
          washingInstructions: sql`excluded.washing_instructions`,
          brandSizeChartImageUrl: sql`excluded.brand_size_chart_image_url`,
          updatedAt: sql`now()`,
        },
      });
  }

  // 5. Seed Default Occasions for Outfit Styling
  console.log(`Seeding ${DEFAULT_OCCASIONS.length} default occasions...`);
  await db
    .insert(occasions)
    .values(DEFAULT_OCCASIONS)
    .onConflictDoUpdate({
      target: occasions.slug,
      set: {
        name: sql`excluded.name`,
        description: sql`excluded.description`,
        icon: sql`excluded.icon`,
        sortOrder: sql`excluded.sort_order`,
      },
    });

  console.log("Seed completed successfully!");
}

seed()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pgClient.end();
  });

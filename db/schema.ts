import { relations } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  date,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

// ============================================================================
// 1. Catalog: Categories, Brands, Attributes, Products
// ============================================================================

export const categories = pgTable(
  "categories",
  {
    id: integer("id").primaryKey(),
    code: text("code").notNull(),
    name: text("name").notNull(),
    parentId: integer("parent_id").references(
      (): AnyPgColumn => categories.id,
      {
        onDelete: "set null",
      },
    ),
    path: text("path").notNull(),
    logoUrl: text("logo_url"),
    description: text("description"),
    order: integer("order"),
    link: text("link"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index("categories_parent_id_idx").on(t.parentId)],
);

export const brands = pgTable("brands", {
  id: integer("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  logo: text("logo"),
  isEnabled: boolean("is_enabled").default(true).notNull(),
  link: text("link"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const attributeGroups = pgTable("attribute_groups", {
  id: integer("id").primaryKey(),
  code: text("code").notNull(),
  name: text("name").notNull(),
  valueType: text("value_type").notNull(),
  displayType: text("display_type").notNull(),
  isSystem: boolean("is_system").default(false).notNull(),
  isEnabled: boolean("is_enabled").default(true).notNull(),
});

export const attributeValues = pgTable(
  "attribute_values",
  {
    id: integer("id").primaryKey(),
    attributeId: integer("attribute_id")
      .notNull()
      .references(() => attributeGroups.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    value: text("value").notNull(),
    name: text("name"),
    imageUrl: text("image_url"),
    attributeValueOrder: integer("attribute_value_order"),
  },
  (t) => [index("attribute_values_attribute_id_idx").on(t.attributeId)],
);

export const products = pgTable(
  "products",
  {
    id: integer("id").primaryKey(),
    productCode: text("product_code").notNull(),
    name: text("name").notNull(),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    categoryIds: integer("category_ids").array().default([]).notNull(),
    brandId: integer("brand_id").references(() => brands.id, {
      onDelete: "set null",
    }),
    attributeSets: integer("attribute_sets").array().default([]).notNull(),
    madeIn: text("made_in"),
    salePrice: integer("sale_price"),
    originalPrice: integer("original_price"),
    rentalPrice: integer("rental_price").notNull(),
    originalRentalPrice: integer("original_rental_price"),
    depositPrice: integer("deposit_price"),
    costPrice: integer("cost_price"),
    canBeRented: boolean("can_be_rented").default(true).notNull(),
    allowToPurchasing: boolean("allow_to_purchasing").default(false).notNull(),
    primaryImageUrl: text("primary_image_url").notNull(),
    imageUrls: text("image_urls").array().default([]).notNull(),
    isComing: boolean("is_coming").default(false).notNull(),
    isHot: boolean("is_hot").default(false).notNull(),
    moreInfo: text("more_info"),
    moreInfoOutside: text("more_info_outside"),
    description: text("description"),
    washingInstructions: text("washing_instructions"),
    brandSizeChartImageUrl: text("brand_size_chart_image_url"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("products_category_id_idx").on(t.categoryId),
    index("products_brand_id_idx").on(t.brandId),
    index("products_rental_price_idx").on(t.rentalPrice),
    index("products_is_hot_idx").on(t.isHot),
    index("products_code_idx").on(t.productCode),
  ],
);

// ============================================================================
// 2. Users & Reviews
// ============================================================================

export const users = pgTable(
  "users",
  {
    /** Matches Supabase auth.users.id (UUID) */
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull(),
    name: text("name"),
    avatarUrl: text("avatar_url"),
    provider: text("provider").default("google").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [uniqueIndex("users_email_idx").on(t.email)],
);

export const reviews = pgTable(
  "reviews",
  {
    id: serial("id").primaryKey(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Rating from 1 to 5 */
    rating: integer("rating").notNull(),
    /** Product review comment */
    comment: text("comment").notNull(),
    /** Optional feedback specifically about the rental experience */
    rentalFeedback: text("rental_feedback"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("reviews_product_id_idx").on(t.productId),
    index("reviews_user_id_idx").on(t.userId),
  ],
);

// ============================================================================
// 2b. Rentals (user bookings; also drives product "rented / available" status)
// ============================================================================

export const rentals = pgTable(
  "rentals",
  {
    id: serial("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    /** First rental day, `YYYY-MM-DD` (Vietnam time). */
    startDate: date("start_date", { mode: "string" }).notNull(),
    /** Last rental day (inclusive), `YYYY-MM-DD`. */
    endDate: date("end_date", { mode: "string" }).notNull(),
    days: integer("days").notNull(),
    /** Rental price per day at booking time. */
    pricePerDay: integer("price_per_day").notNull(),
    /** Flat discount for 3 / 7 day rentals. */
    discount: integer("discount").default(0).notNull(),
    totalPrice: integer("total_price").notNull(),
    depositPrice: integer("deposit_price"),
    /** 'pending' | 'confirmed' | 'returned' | 'cancelled' (see lib/rental.ts) */
    status: text("status").default("pending").notNull(),
    contactName: text("contact_name").notNull(),
    contactPhone: text("contact_phone").notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("rentals_product_dates_idx").on(t.productId, t.startDate, t.endDate),
    index("rentals_user_id_idx").on(t.userId, t.createdAt),
  ],
);

// ============================================================================
// 3. Occasions & Pre-styled Outfits (Mannequin Lookbook / AI Styling)
// ============================================================================

export const occasions = pgTable(
  "occasions",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    icon: text("icon"),
    coverImageUrl: text("cover_image_url"),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [uniqueIndex("occasions_slug_idx").on(t.slug)],
);

export const outfits = pgTable(
  "outfits",
  {
    id: serial("id").primaryKey(),
    occasionId: integer("occasion_id").references(() => occasions.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    description: text("description"),
    /** Full look / mannequin photo */
    mannequinImageUrl: text("mannequin_image_url"),
    /** Styling advice: shoes, bag, accessories, hair/makeup */
    stylingTips: text("styling_tips"),
    styleTag: text("style_tag"),
    season: text("season"),
    isPublished: boolean("is_published").default(true).notNull(),
    /** True for outfits created by `db/seed-outfits.ts` (safe to regenerate). */
    isAutoGenerated: boolean("is_auto_generated").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index("outfits_occasion_id_idx").on(t.occasionId)],
);

export const outfitItems = pgTable(
  "outfit_items",
  {
    id: serial("id").primaryKey(),
    outfitId: integer("outfit_id")
      .notNull()
      .references(() => outfits.id, { onDelete: "cascade" }),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    /** Role in the outfit, e.g. 'váy', 'áo khoác', 'túi', 'phụ kiện' */
    role: text("role").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
  },
  (t) => [
    index("outfit_items_outfit_id_idx").on(t.outfitId),
    index("outfit_items_product_id_idx").on(t.productId),
  ],
);

// ============================================================================
// Drizzle Relations
// ============================================================================

export const categoriesRelations = relations(categories, ({ one, many }) => ({
  parent: one(categories, {
    fields: [categories.parentId],
    references: [categories.id],
    relationName: "category_hierarchy",
  }),
  children: many(categories, { relationName: "category_hierarchy" }),
  products: many(products),
}));

export const brandsRelations = relations(brands, ({ many }) => ({
  products: many(products),
}));

export const attributeGroupsRelations = relations(
  attributeGroups,
  ({ many }) => ({
    values: many(attributeValues),
  }),
);

export const attributeValuesRelations = relations(
  attributeValues,
  ({ one }) => ({
    group: one(attributeGroups, {
      fields: [attributeValues.attributeId],
      references: [attributeGroups.id],
    }),
  }),
);

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
  brand: one(brands, {
    fields: [products.brandId],
    references: [brands.id],
  }),
  reviews: many(reviews),
  rentals: many(rentals),
  outfitItems: many(outfitItems),
}));

export const usersRelations = relations(users, ({ many }) => ({
  reviews: many(reviews),
  rentals: many(rentals),
}));

export const rentalsRelations = relations(rentals, ({ one }) => ({
  user: one(users, {
    fields: [rentals.userId],
    references: [users.id],
  }),
  product: one(products, {
    fields: [rentals.productId],
    references: [products.id],
  }),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  product: one(products, {
    fields: [reviews.productId],
    references: [products.id],
  }),
  user: one(users, {
    fields: [reviews.userId],
    references: [users.id],
  }),
}));

export const occasionsRelations = relations(occasions, ({ many }) => ({
  outfits: many(outfits),
}));

export const outfitsRelations = relations(outfits, ({ one, many }) => ({
  occasion: one(occasions, {
    fields: [outfits.occasionId],
    references: [occasions.id],
  }),
  items: many(outfitItems),
}));

export const outfitItemsRelations = relations(outfitItems, ({ one }) => ({
  outfit: one(outfits, {
    fields: [outfitItems.outfitId],
    references: [outfits.id],
  }),
  product: one(products, {
    fields: [outfitItems.productId],
    references: [products.id],
  }),
}));

// ============================================================================
// Inferred TypeScript Types
// ============================================================================

export type DbCategory = typeof categories.$inferSelect;
export type DbBrand = typeof brands.$inferSelect;
export type DbProduct = typeof products.$inferSelect;
export type DbUser = typeof users.$inferSelect;
export type DbReview = typeof reviews.$inferSelect;
export type DbRental = typeof rentals.$inferSelect;
export type DbOccasion = typeof occasions.$inferSelect;
export type DbOutfit = typeof outfits.$inferSelect;
export type DbOutfitItem = typeof outfitItems.$inferSelect;

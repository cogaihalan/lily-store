import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, ShieldCheck, Shirt, Star } from "lucide-react";
import { ProductCard } from "@/components/plp/ProductCard";
import { ProductDetailGallery } from "@/components/product/ProductDetailGallery";
import { ProductPurchaseBox } from "@/components/product/ProductPurchaseBox";
import { ProductReviewsSection } from "@/components/product/ProductReviewsSection";
import { getProductDetailById } from "@/lib/db/products";

function ProductDetailSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="h-5 w-64 animate-pulse rounded-lg bg-pink-soft/70" />
      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="aspect-3/4 animate-pulse rounded-3xl bg-pink-soft/60 lg:col-span-6" />
        <div className="space-y-4 lg:col-span-6">
          <div className="h-8 w-3/4 animate-pulse rounded-xl bg-pink-soft/70" />
          <div className="h-36 animate-pulse rounded-2xl bg-pink-soft/60" />
          <div className="h-12 animate-pulse rounded-2xl bg-pink-soft/70" />
        </div>
      </div>
    </div>
  );
}

async function ProductDetailContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const { id } = await paramsPromise;
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) {
    notFound();
  }

  const data = await getProductDetailById(productId);
  if (!data) {
    notFound();
  }

  const {
    product,
    brand,
    category,
    attributes,
    reviews,
    averageRating,
    reviewCount,
    relatedProducts,
  } = data;

  const hasRentalDiscount =
    typeof product.originalRentalPrice === "number" &&
    product.originalRentalPrice > product.rentalPrice;
  const discountPercent = hasRentalDiscount
    ? Math.round(
        ((product.originalRentalPrice! - product.rentalPrice) /
          product.originalRentalPrice!) *
          100
      )
    : 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-foreground/60"
      >
        <Link href="/" className="transition-colors hover:text-pink-primary">
          Trang chủ
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link
          href="/all-categories"
          className="transition-colors hover:text-pink-primary"
        >
          Tất cả sản phẩm
        </Link>
        {category && (
          <>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link
              href={`/all-categories?categories=${category.id}`}
              className="transition-colors hover:text-pink-primary"
            >
              {category.name}
            </Link>
          </>
        )}
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="truncate font-semibold text-foreground">
          {product.productCode}
        </span>
      </nav>

      {/* Main 2-column Product Section */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left: Image Gallery */}
        <div className="lg:col-span-6">
          <ProductDetailGallery
            name={product.name}
            primaryImageUrl={product.primaryImageUrl}
            imageUrls={product.imageUrls}
            isHot={product.isHot}
            discountPercent={discountPercent}
          />
        </div>

        {/* Right: Info & Purchase Box */}
        <div className="space-y-6 lg:col-span-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-pink-text">
              {brand && (
                <Link
                  href={`/all-categories?brands=${brand.id}`}
                  className="rounded-full bg-pink-soft px-3 py-1 uppercase transition-colors hover:bg-pink-primary hover:text-white"
                >
                  {brand.name}
                </Link>
              )}
              <span className="rounded-full border border-pink-border bg-white px-3 py-1 font-mono text-[11px] text-foreground/70">
                Mã: {product.productCode}
              </span>
              {reviewCount > 0 && (
                <a
                  href="#reviews"
                  className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-amber-700 transition-colors hover:bg-amber-100"
                >
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  <span>{averageRating}</span>
                  <span className="text-amber-700/70">({reviewCount})</span>
                </a>
              )}
            </div>

            <h1 className="mt-3 font-display text-2xl font-bold leading-snug text-foreground sm:text-3xl">
              {product.name}
            </h1>
          </div>

          <ProductPurchaseBox product={product} />

          {/* Product Details & Attributes */}
          <div className="space-y-3 rounded-2xl border border-pink-border/80 bg-white p-5">
            <h2 className="text-sm font-bold text-foreground">
              Thông tin chi tiết
            </h2>

            {product.description && (
              <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/80">
                {product.description}
              </p>
            )}

            <dl className="divide-y divide-pink-border/50 text-xs">
              {product.madeIn && (
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-foreground/60">Xuất xứ</dt>
                  <dd className="font-semibold text-foreground">
                    {product.madeIn}
                  </dd>
                </div>
              )}
              {product.washingInstructions && (
                <div className="flex justify-between gap-4 py-2">
                  <dt className="flex items-center gap-1.5 text-foreground/60">
                    <Shirt className="h-3.5 w-3.5 text-pink-primary" />
                    <span>Hướng dẫn giặt</span>
                  </dt>
                  <dd className="font-semibold text-foreground">
                    {product.washingInstructions}
                  </dd>
                </div>
              )}
              {attributes.map((attr) => (
                <div
                  key={attr.groupName}
                  className="flex justify-between gap-4 py-2"
                >
                  <dt className="shrink-0 text-foreground/60">
                    {attr.groupName}
                  </dt>
                  <dd className="text-right font-semibold text-foreground">
                    {attr.values.join(", ")}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="flex items-center gap-2 rounded-xl bg-pink-surface/70 px-3 py-2 text-xs text-pink-text">
              <ShieldCheck className="h-4 w-4 shrink-0 text-pink-primary" />
              <span>
                Trang phục được giặt hấp & kiểm tra kỹ lưỡng trước khi giao đến
                tay khách hàng.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <ProductReviewsSection
        productId={product.id}
        initialReviews={reviews}
        initialAverageRating={averageRating}
      />

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-12">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-foreground">
              Có thể bạn cũng thích
            </h2>
            {category && (
              <Link
                href={`/all-categories?categories=${category.id}`}
                className="text-xs font-semibold text-pink-primary hover:underline"
              >
                Xem thêm →
              </Link>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {relatedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<ProductDetailSkeleton />}>
      <ProductDetailContent paramsPromise={params} />
    </Suspense>
  );
}

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HomeCategorySection } from "@/components/home/HomeCategorySection";
import { homeCategories } from "@/lib/data";

export default function HomePage() {
  const occasionItems = homeCategories.filter((item) => item.type === "icon1");
  const styleItems = homeCategories.filter((item) => item.type === "icon2");

  return (
    <div className="flex flex-col">
      <HomeCategorySection title="Mặc Vào Dịp..." items={occasionItems} />
      <HomeCategorySection
        title="Mặc Theo Phong Cách..."
        items={styleItems}
        tinted
      />

      <section className="bg-white py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-center px-4 text-center sm:px-6 lg:px-8">
          <p className="text-sm font-medium text-pink-text/80">
            Khám phá toàn bộ bộ sưu tập váy đầm, áo dài và trang phục thiết kế
          </p>
          <Link
            href="/all-categories"
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-pink-primary px-7 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-pink-primary-hover hover:shadow-md"
          >
            <span>Xem tất cả sản phẩm</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

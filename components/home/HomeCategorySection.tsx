import Link from "next/link";
import { getImageUrl } from "@/lib/constants";
import type { HomeCategoryItem } from "@/types/store";

interface HomeCategorySectionProps {
  title: string;
  items: HomeCategoryItem[];
  tinted?: boolean;
}

export function HomeCategorySection({
  title,
  items,
  tinted = false,
}: HomeCategorySectionProps) {
  return (
    <section
      className={`border-b border-pink-border/50 py-12 sm:py-16 ${
        tinted ? "bg-pink-surface/70" : "bg-white"
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="mb-9 text-center font-display text-3xl font-bold tracking-tight text-pink-heading sm:text-4xl">
          {title}
        </h2>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8 lg:gap-3.5">
          {items.map((item) => (
            <Link
              key={item.id}
              href={item.url}
              className="group flex flex-col items-center text-center focus:outline-none"
            >
              <div className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl border border-pink-border bg-white p-4 shadow-2xs transition-all duration-200 group-hover:-translate-y-1 group-hover:border-pink-primary group-hover:shadow-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getImageUrl(item.imageUrl)}
                  alt={item.caption || item.name}
                  className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                />
              </div>
              <span className="mt-3 line-clamp-2 text-xs font-bold text-pink-text transition-colors group-hover:text-pink-primary sm:text-sm">
                {item.caption || item.name}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

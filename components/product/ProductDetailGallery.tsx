"use client";

import { useState } from "react";
import Image from "next/image";
import { Flame } from "lucide-react";
import { IMAGE_SIZE, getImageUrl } from "@/lib/constants";

interface ProductDetailGalleryProps {
  name: string;
  primaryImageUrl: string;
  imageUrls?: string[];
  isHot?: boolean;
  discountPercent?: number;
}

export function ProductDetailGallery({
  name,
  primaryImageUrl,
  imageUrls = [],
  isHot,
  discountPercent = 0,
}: ProductDetailGalleryProps) {
  const uniqueRaw = Array.from(
    new Set([primaryImageUrl, ...imageUrls].filter(Boolean))
  );
  const [selectedIndex, setSelectedIndex] = useState(0);

  const mainImages = uniqueRaw
    .map((u) => getImageUrl(u, IMAGE_SIZE.detail))
    .filter(Boolean);
  const thumbImages = uniqueRaw
    .map((u) => getImageUrl(u, IMAGE_SIZE.thumb))
    .filter(Boolean);

  const activeImage = mainImages[selectedIndex] ?? mainImages[0] ?? "";

  return (
    <div className="space-y-3">
      <div className="relative aspect-3/4 w-full overflow-hidden rounded-3xl border border-pink-border/80 bg-pink-surface shadow-xs">
        {activeImage && (
          <Image
            src={activeImage}
            alt={name}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover object-top"
          />
        )}

        <div className="pointer-events-none absolute top-3.5 left-3.5 flex flex-col gap-1.5">
          {isHot && (
            <span className="inline-flex items-center gap-1 rounded-full bg-pink-primary/95 px-3 py-1 text-xs font-bold tracking-wide text-white shadow-xs">
              <Flame className="h-3.5 w-3.5" />
              HOT
            </span>
          )}
          {discountPercent > 0 && (
            <span className="inline-flex w-fit items-center rounded-full bg-rose-600 px-2.5 py-1 text-xs font-bold text-white shadow-xs">
              -{discountPercent}%
            </span>
          )}
        </div>
      </div>

      {thumbImages.length > 1 && (
        <div className="grid grid-cols-5 gap-2.5 sm:grid-cols-6">
          {thumbImages.map((src, idx) => (
            <button
              key={`${src}-${idx}`}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              className={`relative aspect-3/4 cursor-pointer overflow-hidden rounded-xl border-2 bg-pink-surface transition-all ${
                idx === selectedIndex
                  ? "border-pink-primary ring-2 ring-pink-primary/25"
                  : "border-pink-border/60 opacity-75 hover:opacity-100"
              }`}
              aria-label={`Xem ảnh ${idx + 1}`}
            >
              <Image
                src={src}
                alt={`${name} - ảnh ${idx + 1}`}
                fill
                sizes="100px"
                className="object-cover object-top"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

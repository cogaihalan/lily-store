import { Suspense } from "react";
import { PLPClient } from "@/components/plp/PLPClient";
import { queryProductsFromDb } from "@/lib/db/products";
import { parsePLPSearchParams } from "@/lib/plp-query";

function PLPSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex gap-7">
        <div className="hidden h-140 w-64 shrink-0 animate-pulse rounded-2xl bg-pink-soft/70 lg:block xl:w-72" />
        <div className="flex-1 space-y-6">
          <div className="h-14 animate-pulse rounded-2xl bg-pink-soft/70" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="aspect-3/5 animate-pulse rounded-2xl bg-pink-soft/60"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

type RawSearchParams = Record<string, string | string[] | undefined>;

function toURLSearchParams(raw: RawSearchParams): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string") {
      params.set(key, value);
    } else if (Array.isArray(value) && value[0]) {
      params.set(key, value[0]);
    }
  }
  return params;
}

async function PLPServerContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<RawSearchParams>;
}) {
  const rawParams = await searchParamsPromise;
  const filters = parsePLPSearchParams(toURLSearchParams(rawParams));
  const result = await queryProductsFromDb(filters);

  return <PLPClient result={result} />;
}

export default function AllCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  return (
    <Suspense fallback={<PLPSkeleton />}>
      <PLPServerContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}

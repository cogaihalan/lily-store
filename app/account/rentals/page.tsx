import { Suspense } from "react";
import type { Metadata } from "next";
import {
  MyRentalsList,
  RentalLoginPrompt,
} from "@/components/rental/MyRentals";
import { getUserRentals } from "@/lib/db/rentals";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Đơn thuê của tôi | Lily Store",
};

function RentalsSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="h-36 animate-pulse rounded-2xl bg-pink-soft/60"
        />
      ))}
    </div>
  );
}

async function RentalsContent() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return (
      <p className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-800">
        Hệ thống đăng nhập chưa được cấu hình.
      </p>
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return <RentalLoginPrompt />;

  const rentals = await getUserRentals(user.id);
  return <MyRentalsList rentals={rentals} />;
}

export default function MyRentalsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-2xl font-bold text-foreground">
        Đơn thuê của tôi
      </h1>
      <p className="mt-1 mb-6 text-sm text-foreground/65">
        Theo dõi lịch thuê và trạng thái các món bạn đã đặt.
      </p>
      <Suspense fallback={<RentalsSkeleton />}>
        <RentalsContent />
      </Suspense>
    </div>
  );
}

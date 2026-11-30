import { NextRequest, NextResponse } from "next/server";
import {
  RentalBookingError,
  createRentals,
  getUserRentals,
  type RentalRequestItem,
} from "@/lib/db/rentals";
import {
  MAX_RENTAL_DAYS,
  MIN_RENTAL_DAYS,
  isRentalDays,
  isValidIsoDate,
} from "@/lib/rental";
import { requireUser } from "@/lib/supabase/require-user";
import { syncSupabaseUserToDb } from "@/lib/supabase/sync-user";

const MAX_ITEMS_PER_ORDER = 10;
const PHONE_RE = /^(\+84|84|0)\d{9,10}$/;

export async function GET() {
  const auth = await requireUser("Vui lòng đăng nhập để xem đơn thuê");
  if (auth.response) return auth.response;

  try {
    const rentals = await getUserRentals(auth.user.id);
    return NextResponse.json({ rentals });
  } catch (err) {
    console.error("GET /api/rentals error:", err);
    return NextResponse.json(
      { error: "Không thể tải danh sách đơn thuê" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireUser("Vui lòng đăng nhập để thuê đồ");
  if (auth.response) return auth.response;
  const { user } = auth;

  let body: {
    items?: unknown;
    contactName?: unknown;
    contactPhone?: unknown;
    note?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu gửi lên không hợp lệ" },
      { status: 400 },
    );
  }

  // --- Validate items (prices are never read from the client) -------------
  if (
    !Array.isArray(body.items) ||
    body.items.length === 0 ||
    body.items.length > MAX_ITEMS_PER_ORDER
  ) {
    return NextResponse.json(
      {
        error: `Vui lòng chọn từ 1 đến ${MAX_ITEMS_PER_ORDER} sản phẩm để thuê`,
      },
      { status: 400 },
    );
  }

  const items: RentalRequestItem[] = [];
  const seen = new Set<number>();
  for (const raw of body.items as Array<Record<string, unknown>>) {
    const productId = Number(raw?.productId);
    const days = Number(raw?.days);
    const startDate = raw?.startDate;

    if (!Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json(
        { error: "Sản phẩm không hợp lệ" },
        { status: 400 },
      );
    }
    if (!isRentalDays(days)) {
      return NextResponse.json(
        {
          error: `Số ngày thuê cần từ ${MIN_RENTAL_DAYS} đến ${MAX_RENTAL_DAYS} ngày`,
          productId,
        },
        { status: 400 },
      );
    }
    if (!isValidIsoDate(startDate)) {
      return NextResponse.json(
        { error: "Vui lòng chọn ngày bắt đầu thuê hợp lệ", productId },
        { status: 400 },
      );
    }
    if (seen.has(productId)) {
      return NextResponse.json(
        { error: "Mỗi sản phẩm chỉ được đặt thuê một lần trong một đơn" },
        { status: 400 },
      );
    }
    seen.add(productId);
    items.push({ productId, startDate, days });
  }

  // --- Validate contact ----------------------------------------------------
  const metadata = user.user_metadata ?? {};
  const fallbackName =
    (metadata.full_name as string | undefined) ??
    (metadata.name as string | undefined) ??
    user.email?.split("@")[0] ??
    "Khách hàng";
  const contactName =
    typeof body.contactName === "string" && body.contactName.trim()
      ? body.contactName.trim()
      : fallbackName;
  const contactPhone =
    typeof body.contactPhone === "string"
      ? body.contactPhone.replace(/[\s.\-()]/g, "")
      : "";
  const note =
    typeof body.note === "string" && body.note.trim()
      ? body.note.trim()
      : null;

  if (contactName.length > 100) {
    return NextResponse.json(
      { error: "Họ tên tối đa 100 ký tự" },
      { status: 400 },
    );
  }
  if (!PHONE_RE.test(contactPhone)) {
    return NextResponse.json(
      { error: "Vui lòng nhập số điện thoại hợp lệ để cửa hàng liên hệ" },
      { status: 400 },
    );
  }
  if (note && note.length > 500) {
    return NextResponse.json(
      { error: "Ghi chú tối đa 500 ký tự" },
      { status: 400 },
    );
  }

  // --- Create ---------------------------------------------------------------
  try {
    await syncSupabaseUserToDb(user);
    const rentals = await createRentals(user.id, items, {
      name: contactName,
      phone: contactPhone,
      note,
    });
    return NextResponse.json({ rentals }, { status: 201 });
  } catch (err) {
    if (err instanceof RentalBookingError) {
      return NextResponse.json(
        { error: err.message, productId: err.productId },
        { status: err.httpStatus },
      );
    }
    console.error("POST /api/rentals error:", err);
    return NextResponse.json(
      { error: "Không thể đặt thuê, vui lòng thử lại" },
      { status: 500 },
    );
  }
}

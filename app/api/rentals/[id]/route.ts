import { NextRequest, NextResponse } from "next/server";
import { RentalBookingError, cancelUserRental } from "@/lib/db/rentals";
import { requireUser } from "@/lib/supabase/require-user";

/** Cancel one of the current user's rentals. */
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireUser("Vui lòng đăng nhập để quản lý đơn thuê");
  if (auth.response) return auth.response;

  const { id } = await context.params;
  const rentalId = Number(id);
  if (!Number.isInteger(rentalId) || rentalId <= 0) {
    return NextResponse.json(
      { error: "Mã đơn thuê không hợp lệ" },
      { status: 400 },
    );
  }

  let body: { status?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu gửi lên không hợp lệ" },
      { status: 400 },
    );
  }

  if (body.status !== "cancelled") {
    return NextResponse.json(
      { error: "Chỉ hỗ trợ huỷ đơn thuê" },
      { status: 400 },
    );
  }

  try {
    await cancelUserRental(auth.user.id, rentalId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof RentalBookingError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.httpStatus },
      );
    }
    console.error("PATCH /api/rentals/[id] error:", err);
    return NextResponse.json(
      { error: "Không thể huỷ đơn thuê, vui lòng thử lại" },
      { status: 500 },
    );
  }
}

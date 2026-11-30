import { NextRequest, NextResponse } from "next/server";
import { getProductRentalStatus } from "@/lib/db/rentals";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) {
    return NextResponse.json(
      { error: "ID sản phẩm không hợp lệ" },
      { status: 400 },
    );
  }

  try {
    const rental = await getProductRentalStatus(productId);
    return NextResponse.json({ rental });
  } catch (err) {
    console.error("GET /api/products/[id]/availability error:", err);
    return NextResponse.json(
      { error: "Không thể tải lịch thuê sản phẩm" },
      { status: 500 },
    );
  }
}

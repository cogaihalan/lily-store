import { NextRequest, NextResponse } from "next/server";
import { queryProductsFromDb } from "@/lib/db/products";
import { parsePLPSearchParams } from "@/lib/plp-query";

export async function GET(request: NextRequest) {
  const filters = parsePLPSearchParams(request.nextUrl.searchParams);
  try {
    const result = await queryProductsFromDb(filters);
    return NextResponse.json(result);
  } catch (err) {
    console.error("GET /api/products error:", err);
    return NextResponse.json(
      { error: "Không thể tải danh sách sản phẩm" },
      { status: 500 }
    );
  }
}

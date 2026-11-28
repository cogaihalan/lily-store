import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { products, reviews } from "@/db/schema";
import { getProductReviews } from "@/lib/db/products";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { syncSupabaseUserToDb } from "@/lib/supabase/sync-user";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) {
    return NextResponse.json(
      { error: "ID sản phẩm không hợp lệ" },
      { status: 400 }
    );
  }

  try {
    const list = await getProductReviews(productId);
    return NextResponse.json({ reviews: list });
  } catch (err) {
    console.error("GET /api/products/[id]/reviews error:", err);
    return NextResponse.json(
      { error: "Không thể tải đánh giá sản phẩm" },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) {
    return NextResponse.json(
      { error: "ID sản phẩm không hợp lệ" },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Hệ thống đăng nhập chưa được cấu hình" },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập để viết đánh giá" },
      { status: 401 }
    );
  }

  let body: {
    rating?: unknown;
    comment?: unknown;
    rentalFeedback?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu gửi lên không hợp lệ" },
      { status: 400 }
    );
  }

  const rating = Number(body.rating);
  const comment = typeof body.comment === "string" ? body.comment.trim() : "";
  const rentalFeedback =
    typeof body.rentalFeedback === "string" && body.rentalFeedback.trim()
      ? body.rentalFeedback.trim()
      : null;

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json(
      { error: "Vui lòng chọn số sao từ 1 đến 5" },
      { status: 400 }
    );
  }

  if (comment.length < 3 || comment.length > 2000) {
    return NextResponse.json(
      { error: "Nội dung đánh giá cần từ 3 đến 2000 ký tự" },
      { status: 400 }
    );
  }

  if (rentalFeedback && rentalFeedback.length > 1000) {
    return NextResponse.json(
      { error: "Nhận xét trải nghiệm thuê tối đa 1000 ký tự" },
      { status: 400 }
    );
  }

  try {
    const [existingProduct] = await db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.id, productId))
      .limit(1);

    if (!existingProduct) {
      return NextResponse.json(
        { error: "Không tìm thấy sản phẩm" },
        { status: 404 }
      );
    }

    await syncSupabaseUserToDb(user);

    const [created] = await db
      .insert(reviews)
      .values({
        productId,
        userId: user.id,
        rating,
        comment,
        rentalFeedback,
      })
      .returning();

    const metadata = user.user_metadata ?? {};
    const userName =
      (metadata.full_name as string | undefined) ??
      (metadata.name as string | undefined) ??
      user.email?.split("@")[0] ??
      "Khách hàng";
    const userAvatarUrl =
      (metadata.avatar_url as string | undefined) ??
      (metadata.picture as string | undefined) ??
      null;

    return NextResponse.json(
      {
        review: {
          id: created.id,
          productId: created.productId,
          rating: created.rating,
          comment: created.comment,
          rentalFeedback: created.rentalFeedback,
          createdAt: created.createdAt.toISOString(),
          user: {
            id: user.id,
            name: userName,
            avatarUrl: userAvatarUrl,
          },
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/products/[id]/reviews error:", err);
    return NextResponse.json(
      { error: "Không thể lưu đánh giá, vui lòng thử lại" },
      { status: 500 }
    );
  }
}

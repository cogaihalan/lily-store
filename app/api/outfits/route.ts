import { NextRequest, NextResponse } from "next/server";
import {
  getOccasionBySlug,
  getOccasionsWithOutfits,
  getOutfitsByOccasionId,
} from "@/lib/db/outfits";

export async function GET(request: NextRequest) {
  const occasionSlug = request.nextUrl.searchParams.get("occasion")?.trim();

  try {
    if (!occasionSlug) {
      const occasions = await getOccasionsWithOutfits();
      return NextResponse.json({ occasions });
    }

    const occasion = await getOccasionBySlug(occasionSlug);
    if (!occasion) {
      return NextResponse.json(
        { error: "Không tìm thấy dịp phù hợp" },
        { status: 404 }
      );
    }

    const outfits = await getOutfitsByOccasionId(occasion.id);
    return NextResponse.json({
      occasion: {
        id: occasion.id,
        slug: occasion.slug,
        name: occasion.name,
        description: occasion.description,
        icon: occasion.icon,
        coverImageUrl: occasion.coverImageUrl,
        outfitCount: outfits.length,
      },
      outfits,
    });
  } catch (err) {
    console.error("GET /api/outfits error:", err);
    return NextResponse.json(
      { error: "Không thể tải gợi ý phối đồ" },
      { status: 500 }
    );
  }
}

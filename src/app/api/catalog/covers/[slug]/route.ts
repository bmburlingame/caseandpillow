import { NextRequest, NextResponse } from "next/server";
import type { CoverDetailResponse } from "@/lib/contracts";
import { getCoverBySlug } from "@/lib/db/catalog";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const cover = await getCoverBySlug(slug);
    if (!cover) {
      return NextResponse.json({ error: "Cover not found." }, { status: 404 });
    }
    const payload: CoverDetailResponse = { cover };
    return NextResponse.json(payload);
  } catch (error) {
    console.error("[GET /api/catalog/covers/[slug]] error:", error);
    return NextResponse.json(
      { error: "Failed to load cover details." },
      { status: 500 }
    );
  }
}

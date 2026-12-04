import { NextRequest, NextResponse } from "next/server";
import type { CoverFilterParams, CoversListResponse, SeasonSlug } from "@/lib/contracts";
import { listCovers } from "@/lib/db/catalog";
import { isUuid } from "@/lib/db/validation";

export const dynamic = "force-dynamic";

const VALID_SEASONS = new Set<SeasonSlug>(["spring", "summer", "fall", "winter"]);

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const filters: CoverFilterParams = {};

    const insertVariantId = sp.get("insertVariantId")?.trim();
    if (insertVariantId) {
      if (!isUuid(insertVariantId)) {
        return NextResponse.json(
          { error: "insertVariantId must be a valid UUID." },
          { status: 400 }
        );
      }
      filters.insertVariantId = insertVariantId;
    }

    const season = sp.get("season")?.trim().toLowerCase() as SeasonSlug | undefined;
    if (season) {
      if (!VALID_SEASONS.has(season)) {
        return NextResponse.json(
          { error: "season must be one of spring, summer, fall, or winter." },
          { status: 400 }
        );
      }
      filters.season = season;
    }

    const color = sp.get("color")?.trim();
    if (color) {
      filters.color = color;
    }

    const material = sp.get("material")?.trim();
    if (material) {
      filters.material = material;
    }

    const includeOutOfStockRaw = sp.get("includeOutOfStock");
    if (includeOutOfStockRaw !== null) {
      filters.includeOutOfStock = includeOutOfStockRaw !== "false" && includeOutOfStockRaw !== "0";
    }

    const covers = await listCovers(filters);
    const payload: CoversListResponse = { covers, filters };
    return NextResponse.json(payload);
  } catch (error) {
    console.error("[GET /api/catalog/covers] error:", error);
    return NextResponse.json(
      { error: "Failed to load pillow covers." },
      { status: 500 }
    );
  }
}

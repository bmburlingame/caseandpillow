import { NextResponse } from "next/server";
import type { SeasonalCollectionsResponse } from "@/lib/contracts";
import { listSeasonalCollections } from "@/lib/db/catalog";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const collections = await listSeasonalCollections();
    const payload: SeasonalCollectionsResponse = { collections };
    return NextResponse.json(payload);
  } catch (error) {
    console.error("[GET /api/catalog/seasons] error:", error);
    return NextResponse.json(
      { error: "Failed to load seasonal collections." },
      { status: 500 }
    );
  }
}

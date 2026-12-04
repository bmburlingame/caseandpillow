import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/db/auth";
import { listSeasonalCollections } from "@/lib/db/catalog";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const collections = await listSeasonalCollections();
    return NextResponse.json({ collections });
  } catch (error) {
    console.error("[GET /api/admin/seasons] error:", error);
    return NextResponse.json(
      { error: "Failed to load seasonal collections." },
      { status: 500 }
    );
  }
}

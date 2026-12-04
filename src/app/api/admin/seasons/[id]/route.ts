import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { updateAdminSeason } from "@/lib/db/admin";
import { requireAdminUser } from "@/lib/db/auth";
import { isUuid } from "@/lib/db/validation";

export const dynamic = "force-dynamic";

const updateSeasonSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  headline: z.string().trim().min(2).max(200).optional(),
  description: z.string().trim().min(2).max(2000).optional(),
  shipmentWindowLabel: z.string().trim().min(2).max(160).optional(),
  heroImageUrl: z.string().trim().max(500).optional(),
  paletteHexes: z.array(z.string().trim().min(4).max(20)).max(8).optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Invalid season ID." }, { status: 400 });
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = updateSeasonSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid season update payload.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const collection = await updateAdminSeason(id, parsed.data);
    if (!collection) {
      return NextResponse.json({ error: "Season not found." }, { status: 404 });
    }
    return NextResponse.json({ collection });
  } catch (error) {
    console.error("[PATCH /api/admin/seasons/[id]] error:", error);
    return NextResponse.json({ error: "Failed to update season." }, { status: 500 });
  }
}

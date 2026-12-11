import { NextRequest, NextResponse } from "next/server";
import { getMediaAsset } from "@/lib/db/media";
import { isUuid } from "@/lib/db/validation";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Invalid image id." }, { status: 400 });
  }

  try {
    const asset = await getMediaAsset(id);
    if (!asset) {
      return NextResponse.json({ error: "Image not found." }, { status: 404 });
    }

    return new NextResponse(new Uint8Array(asset.data), {
      status: 200,
      headers: {
        "Content-Type": asset.content_type,
        "Content-Length": String(asset.byte_size),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    console.error("[GET /api/media/[id]] error:", error);
    return NextResponse.json({ error: "Failed to load image." }, { status: 500 });
  }
}

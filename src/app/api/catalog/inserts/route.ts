import { NextResponse } from "next/server";
import type { InsertsListResponse } from "@/lib/contracts";
import { listInserts } from "@/lib/db/catalog";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const inserts = await listInserts();
    const payload: InsertsListResponse = { inserts };
    return NextResponse.json(payload);
  } catch (error) {
    console.error("[GET /api/catalog/inserts] error:", error);
    return NextResponse.json(
      { error: "Failed to load pillow inserts." },
      { status: 500 }
    );
  }
}

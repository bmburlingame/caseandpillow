import { NextResponse } from "next/server";
import { query } from "@/lib/db/pool";

export const dynamic = "force-dynamic";

export async function GET() {
  const timestamp = new Date().toISOString();
  try {
    await query("SELECT 1");
    return NextResponse.json(
      {
        status: "ok",
        database: "ok",
        timestamp,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[health] database connectivity check failed:", error);
    return NextResponse.json(
      {
        status: "degraded",
        database: "error",
        timestamp,
      },
      { status: 503 }
    );
  }
}

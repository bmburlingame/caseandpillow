import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    database: "unconfigured",
    timestamp: new Date().toISOString(),
  });
}

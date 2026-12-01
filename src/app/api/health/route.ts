import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 15;

const noStore = { "Cache-Control": "no-store" };

/** Liveness plus a real database ping. Never returns connection details or error text. */
export async function GET() {
  try {
    const conn = await connectDB();
    await conn.connection.db?.admin().ping();
    return NextResponse.json({ status: "ok", db: "up" }, { headers: noStore });
  } catch (err) {
    console.error("Health check failed:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Database unavailable" }, { status: 503, headers: noStore });
  }
}

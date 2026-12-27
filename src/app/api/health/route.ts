import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongodb";

export const dynamic = "force-dynamic";

// Для зовнішньої перевірки доступності: 200 — сайт і база працюють, 503 — ні
export async function GET() {
  try {
    const { connection } = await connectToDatabase();
    await connection.db?.command({ ping: 1 });

    return NextResponse.json({ status: "ok" });
  } catch (error) {
    // Саме warn: про збій і так повідомить перевірка, а Sentry збирає лише error
    console.warn("Health check failed:", error);
    return NextResponse.json({ status: "error" }, { status: 503 });
  }
}

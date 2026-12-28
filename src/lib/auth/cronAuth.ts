import { NextResponse } from "next/server";
import { safeEqual } from "@/lib/auth/safeEqual";

/**
 * Vercel сам додає до запитів за розкладом заголовок
 * Authorization: Bearer <CRON_SECRET>. null — запит справжній.
 */
export function getCronAuthError(request: Request): NextResponse | null {
  const secret = process.env.CRON_SECRET;

  if (!secret) {
    console.error("CRON_SECRET не заданий");
    return NextResponse.json({ error: "Not configured" }, { status: 500 });
  }

  const authorization = request.headers.get("authorization") ?? "";

  if (!safeEqual(authorization, `Bearer ${secret}`)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return null;
}

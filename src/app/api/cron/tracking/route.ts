import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongodb";
import { safeEqual } from "@/lib/auth/safeEqual";
import { refreshTracking } from "@/services/orderTracking";
import { retryAdminNotifications } from "@/services/adminOrderNotifications";

// Щоденний запуск від Vercel Cron (див. vercel.json).
// Vercel сам додає заголовок Authorization: Bearer <CRON_SECRET>.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;

  if (!secret) {
    console.error("CRON_SECRET не заданий");
    return NextResponse.json({ error: "Not configured" }, { status: 500 });
  }

  const authorization = request.headers.get("authorization") ?? "";

  if (!safeEqual(authorization, `Bearer ${secret}`)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectToDatabase();

    // Спершу досилаємо власнику пропущені замовлення: збій трекінгу не має цьому заважати
    const adminNotifications = await retryAdminNotifications().catch(
      (error: unknown) => {
        console.error("Cron admin notifications error:", error);
        return null;
      },
    );

    const result = await refreshTracking({ force: true });
    return NextResponse.json({ ...result, adminNotifications });
  } catch (error) {
    console.error("Cron tracking error:", error);
    return NextResponse.json({ error: "Tracking failed" }, { status: 502 });
  }
}

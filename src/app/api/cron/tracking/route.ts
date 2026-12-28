import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongodb";
import { getCronAuthError } from "@/lib/auth/cronAuth";
import { refreshTracking } from "@/services/orderTracking";
import { retryAdminNotifications } from "@/services/adminOrderNotifications";

// Щоденний запуск від Vercel Cron (див. vercel.json)
export async function GET(request: Request) {
  const authError = getCronAuthError(request);
  if (authError) return authError;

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

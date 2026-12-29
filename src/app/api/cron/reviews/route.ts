import { NextResponse } from "next/server";
import { getCronAuthError } from "@/lib/auth/cronAuth";
import { connectToDatabase } from "@/lib/db/mongodb";
import { refreshReviewPages } from "@/lib/reviews/reviewCache";
import { SITE_URL } from "@/lib/seo/config";
import { sendAdminMessage } from "@/lib/telegram/sendAdminMessage";
import { syncPromReviews } from "@/services/promReviews";

export const maxDuration = 60;

const TIME_BUDGET_MS = 40_000;

// Раз на день від Vercel Cron (див. vercel.json): забираємо нові відгуки з Prom
export async function GET(request: Request) {
  const authError = getCronAuthError(request);
  if (authError) return authError;

  try {
    await connectToDatabase();

    const result = await syncPromReviews({ timeBudgetMs: TIME_BUDGET_MS });
    if (result.added > 0) refreshReviewPages();

    // Під час першого завантаження не пишемо: там відразу багато старих
    if (result.addedLow > 0 && !result.isFirstLoad) {
      await sendAdminMessage(
        `⚠️ З Prom додалися відгуки з оцінкою 1–3: ${result.addedLow}.\nПереглянути: ${SITE_URL}/admin/reviews?filter=low`,
      );
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Cron reviews error:", error);
    // Частину відгуків могли встигнути зберегти
    refreshReviewPages();

    return NextResponse.json({ error: "Reviews failed" }, { status: 502 });
  }
}

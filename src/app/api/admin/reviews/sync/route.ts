import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongodb";
import { refreshReviewPages } from "@/lib/reviews/reviewCache";
import { syncPromReviews } from "@/services/promReviews";

export const maxDuration = 60;

// Коротко, щоб в адмінці було видно, як росте кількість
const TIME_BUDGET_MS = 15_000;

// Кнопка «Оновити з Prom». Перше завантаження сторінка викликає кілька разів
export async function POST() {
  try {
    await connectToDatabase();

    const result = await syncPromReviews({ timeBudgetMs: TIME_BUDGET_MS });
    if (result.added > 0) refreshReviewPages();

    return NextResponse.json(result);
  } catch (error) {
    console.error("Prom reviews sync error:", error);
    // Частину відгуків могли встигнути зберегти
    refreshReviewPages();

    return NextResponse.json(
      { error: "Не вдалося оновити відгуки з Prom. Спробуйте пізніше." },
      { status: 502 },
    );
  }
}

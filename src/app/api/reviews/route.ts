import { NextResponse, after } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db/mongodb";
import { getClientIp } from "@/lib/http/getClientIp";
import { refreshReviewPages } from "@/lib/reviews/reviewCache";
import { isRateLimited } from "@/services/rateLimit";
import {
  createSiteReview,
  getReviewInvite,
  notifyAdminAboutReview,
} from "@/services/siteReviews";
import { reviewCreateSchema } from "@/validations/review.schema";

const REVIEW_LIMIT = 10;
const REVIEW_WINDOW_MS = 60 * 60 * 1000;

export async function POST(request: Request) {
  const parsed = reviewCreateSchema.safeParse(
    await request.json().catch(() => null),
  );

  if (!parsed.success) {
    const message = Object.values(
      z.flattenError(parsed.error).fieldErrors,
    ).flat()[0];

    return NextResponse.json(
      { error: message ?? "Некоректні дані" },
      { status: 400 },
    );
  }

  try {
    await connectToDatabase();

    const limited = await isRateLimited(`review:${getClientIp(request)}`, {
      limit: REVIEW_LIMIT,
      windowMs: REVIEW_WINDOW_MS,
    });

    if (limited) {
      return NextResponse.json(
        { error: "Забагато спроб. Спробуйте за годину." },
        { status: 429 },
      );
    }

    const { token, ...review } = parsed.data;
    const invite = await getReviewInvite(token);

    if (invite.state === "not-found") {
      return NextResponse.json(
        { error: "Посилання не працює. Відкрийте його з повідомлення ще раз." },
        { status: 404 },
      );
    }

    if (invite.state === "too-early") {
      return NextResponse.json(
        { error: "Відгук можна залишити, коли отримаєте замовлення." },
        { status: 409 },
      );
    }

    const isCreated =
      invite.state === "ready" &&
      (await createSiteReview(invite.order, review));

    if (!isCreated) {
      return NextResponse.json(
        { error: "Ви вже залишили відгук на це замовлення." },
        { status: 409 },
      );
    }

    refreshReviewPages();
    after(() => notifyAdminAboutReview(invite.order, review));

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error("Review create error:", error);
    return NextResponse.json(
      { error: "Не вдалося зберегти відгук. Спробуйте ще раз." },
      { status: 500 },
    );
  }
}

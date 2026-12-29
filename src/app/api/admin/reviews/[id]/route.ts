import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import { refreshReviewPages } from "@/lib/reviews/reviewCache";
import { setReviewStatus } from "@/services/adminReviews";
import { reviewStatusSchema } from "@/validations/review.schema";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const parsed = reviewStatusSchema.safeParse(
    await request.json().catch(() => null),
  );

  if (!parsed.success) {
    return NextResponse.json({ error: "Невідома дія" }, { status: 400 });
  }

  try {
    await connectToDatabase();

    if (
      !isValidObjectId(id) ||
      !(await setReviewStatus(id, parsed.data.status))
    ) {
      return NextResponse.json(
        { error: "Відгук не знайдено" },
        { status: 404 },
      );
    }

    refreshReviewPages();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Review status error:", error);
    return NextResponse.json(
      { error: "Не вдалося зберегти. Спробуйте ще раз." },
      { status: 500 },
    );
  }
}

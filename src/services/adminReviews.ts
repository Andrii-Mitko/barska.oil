import type { QueryFilter } from "mongoose";
import { LOW_RATING_MAX } from "@/lib/reviews/reviewRules";
import { Review } from "@/models/Review";
import type { IReview, ReviewStatus } from "@/types/review";

export const REVIEWS_PER_PAGE = 50;

export const REVIEW_FILTERS = [
  "shown",
  "low",
  "hidden",
  "spam",
  "all",
] as const;

export type ReviewFilter = (typeof REVIEW_FILTERS)[number];
export type ReviewCounts = Record<ReviewFilter, number>;

const HAS_TEXT = { $type: "string", $ne: "" } as const;

const FILTERS: Record<ReviewFilter, QueryFilter<IReview>> = {
  shown: { status: "visible", text: HAS_TEXT },
  low: { status: "visible", text: HAS_TEXT, rating: { $lte: LOW_RATING_MAX } },
  hidden: { status: "hidden" },
  spam: { status: "spam" },
  all: {},
};

export function isReviewFilter(value: unknown): value is ReviewFilter {
  return (
    typeof value === "string" &&
    (REVIEW_FILTERS as readonly string[]).includes(value)
  );
}

export async function getAdminReviews(
  filter: ReviewFilter,
  page: number,
): Promise<{ reviews: IReview[]; counts: ReviewCounts }> {
  const [reviews, ...totals] = await Promise.all([
    Review.find(FILTERS[filter])
      .sort({ writtenAt: -1 })
      .skip((page - 1) * REVIEWS_PER_PAGE)
      .limit(REVIEWS_PER_PAGE)
      .lean<IReview[]>(),
    ...REVIEW_FILTERS.map((key) => Review.countDocuments(FILTERS[key])),
  ]);

  return {
    reviews,
    counts: Object.fromEntries(
      REVIEW_FILTERS.map((key, index) => [key, totals[index]]),
    ) as ReviewCounts,
  };
}

/** false — такого відгуку немає */
export async function setReviewStatus(
  id: string,
  status: ReviewStatus,
): Promise<boolean> {
  const result = await Review.updateOne({ _id: id }, { $set: { status } });
  return result.matchedCount === 1;
}

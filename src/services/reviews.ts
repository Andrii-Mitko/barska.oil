import { unstable_cache } from "next/cache";
import type { QueryFilter } from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import { REVIEWS_TAG } from "@/lib/reviews/reviewCache";
import { Review } from "@/models/Review";
import type { IReview, RatingSummary, ReviewView } from "@/types/review";

const CACHE_SECONDS = 60 * 60;

// Прихований відгук рахуємо в рейтингу, інакше рейтинг був би завищений
const RATED_STATUSES: IReview["status"][] = ["visible", "hidden"];

export interface ReviewStats {
  shop: RatingSummary | null;
  byProduct: Record<string, RatingSummary>;
}

interface ReviewsQuery {
  productSlug?: string;
  limit: number;
  skip?: number;
}

const EMPTY_STATS: ReviewStats = { shop: null, byProduct: {} };

const getCachedStats = unstable_cache(
  async (): Promise<ReviewStats> => {
    await connectToDatabase();

    const summary = {
      average: { $avg: "$rating" },
      count: { $sum: 1 },
    };

    const [{ shop, products }] = await Review.aggregate<{
      shop: RatingSummary[];
      products: (RatingSummary & { _id: string })[];
    }>([
      { $match: { status: { $in: RATED_STATUSES } } },
      {
        $facet: {
          shop: [{ $group: { _id: null, ...summary } }],
          products: [
            { $unwind: "$productSlugs" },
            { $group: { _id: "$productSlugs", ...summary } },
          ],
        },
      },
    ]);

    return {
      shop: shop[0] ? { average: shop[0].average, count: shop[0].count } : null,
      byProduct: Object.fromEntries(
        products.map(({ _id, average, count }) => [_id, { average, count }]),
      ),
    };
  },
  ["review-stats"],
  { tags: [REVIEWS_TAG], revalidate: CACHE_SECONDS },
);

const getCachedReviews = unstable_cache(
  async ({
    productSlug,
    limit,
    skip = 0,
  }: ReviewsQuery): Promise<{ reviews: ReviewView[]; total: number }> => {
    await connectToDatabase();

    const filter: QueryFilter<IReview> = {
      status: "visible",
      text: { $type: "string", $ne: "" },
      ...(productSlug ? { productSlugs: productSlug } : {}),
    };

    const [reviews, total] = await Promise.all([
      Review.find(filter)
        .select("source authorName rating text productNames writtenAt")
        .sort({ writtenAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean<IReview[]>(),
      Review.countDocuments(filter),
    ]);

    return {
      reviews: reviews.map((review) => ({
        id: String(review._id),
        source: review.source,
        authorName: review.authorName,
        rating: review.rating,
        text: review.text ?? "",
        productNames: review.productNames,
        writtenAt: review.writtenAt.toISOString(),
      })),
      total,
    };
  },
  ["reviews-list"],
  { tags: [REVIEWS_TAG], revalidate: CACHE_SECONDS },
);

// Відгуки — доповнення до сторінки: якщо база їх не віддала, товар усе одно показуємо
export async function getReviewStats(): Promise<ReviewStats> {
  try {
    return await getCachedStats();
  } catch (error) {
    console.error("Не вдалося порахувати рейтинг:", error);
    return EMPTY_STATS;
  }
}

/** Вибрані відгуки: з текстом і не приховані, найновіші першими */
export async function getReviews(
  query: ReviewsQuery,
): Promise<{ reviews: ReviewView[]; total: number }> {
  try {
    return await getCachedReviews(query);
  } catch (error) {
    console.error("Не вдалося завантажити відгуки:", error);
    return { reviews: [], total: 0 };
  }
}

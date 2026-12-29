import { SITE_URL } from "@/lib/seo/config";
import { readReviewToken } from "@/lib/reviews/reviewToken";
import { sendAdminMessage } from "@/lib/telegram/sendAdminMessage";
import { Order } from "@/models/Order";
import { Review } from "@/models/Review";
import type { IOrder } from "@/types/order";
import type { IReview } from "@/types/review";
import type { ReviewFormInput } from "@/validations/review.schema";

type ReviewableOrder = Pick<IOrder, "_id" | "orderNumber" | "status" | "items">;

export type ReviewInvite =
  | { state: "ready"; order: ReviewableOrder }
  | { state: "too-early" }
  | { state: "done"; rating: number }
  | { state: "not-found" };

const DUPLICATE_KEY_CODE = 11000;

/** Чи можна за цим посиланням залишити відгук */
export async function getReviewInvite(token: string): Promise<ReviewInvite> {
  const orderId = readReviewToken(token);
  if (!orderId) return { state: "not-found" };

  const [order, review] = await Promise.all([
    Order.findById(orderId)
      .select("orderNumber status items")
      .lean<ReviewableOrder>(),
    Review.findOne({ orderId })
      .select("rating")
      .lean<Pick<IReview, "rating">>(),
  ]);

  if (!order) return { state: "not-found" };
  if (review) return { state: "done", rating: review.rating };
  if (order.status !== "delivered") return { state: "too-early" };

  return { state: "ready", order };
}

/** false — на це замовлення відгук уже є */
export async function createSiteReview(
  order: ReviewableOrder,
  { rating, authorName, text }: ReviewFormInput,
): Promise<boolean> {
  try {
    await Review.create({
      source: "site",
      orderId: String(order._id),
      authorName,
      rating,
      text: text || undefined,
      productSlugs: order.items.map((item) => item.productSlug),
      productNames: order.items.map((item) => item.productName),
      writtenAt: new Date(),
    });
    return true;
  } catch (error) {
    const isDuplicate =
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === DUPLICATE_KEY_CODE;

    if (isDuplicate) return false;
    throw error;
  }
}

export async function notifyAdminAboutReview(
  order: Pick<ReviewableOrder, "orderNumber">,
  { rating, authorName, text }: ReviewFormInput,
): Promise<void> {
  await sendAdminMessage(
    [
      `⭐ Новий відгук на сайті: ${rating} з 5`,
      `👤 ${authorName}${order.orderNumber ? `, замовлення №${order.orderNumber}` : ""}`,
      ...(text ? [`💬 ${text}`] : []),
      `Приховати: ${SITE_URL}/admin/reviews`,
    ].join("\n"),
  );
}

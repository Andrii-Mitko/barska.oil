import { revalidateTag } from "next/cache";

export const REVIEWS_TAG = "reviews";

// Після зміни відгуків: головна, товари й сторінка відгуків оновлюються одразу
export function refreshReviewPages(): void {
  revalidateTag(REVIEWS_TAG, { expire: 0 });
}

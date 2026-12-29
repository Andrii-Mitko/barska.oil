import type { ReviewStatus } from "@/types/review";

export const REVIEW_STATUSES = [
  "visible",
  "hidden",
  "spam",
] as const satisfies readonly ReviewStatus[];

export const REVIEW_TEXT_MAX = 2000;
export const REVIEW_NAME_MAX = 40;

// Про такі відгуки пишемо магазину окремо, а в адмінці для них є вкладка
export const LOW_RATING_MAX = 3;

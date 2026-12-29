export type ReviewSource = "prom" | "site";

// hidden — текст прибрали з сайту, але оцінка лишається в рейтингу.
// spam — не показуємо й не рахуємо
export type ReviewStatus = "visible" | "hidden" | "spam";

export interface IReview {
  _id: string;
  source: ReviewSource;
  // Відгук з Prom: за цим ключем впізнаємо його під час наступних оновлень
  promKey?: string;
  // Відгук із сайту: одне замовлення — один відгук
  orderId?: string;
  authorName: string;
  rating: number;
  text?: string;
  productSlugs: string[];
  productNames: string[];
  status: ReviewStatus;
  writtenAt: Date;
}

export interface RatingSummary {
  average: number;
  count: number;
}

// Те, що бачить відвідувач сайту. Дата рядком, бо дані йдуть через кеш
export interface ReviewView {
  id: string;
  source: ReviewSource;
  authorName: string;
  rating: number;
  text: string;
  productNames: string[];
  writtenAt: string;
}

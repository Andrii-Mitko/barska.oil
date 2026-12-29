// Наш магазин на Prom.ua: звідси беремо відгуки й сюди ведуть посилання
export const PROM_REVIEWS_URL = "https://barskaoliya.prom.ua/ua/testimonials";

// Номер товару на Prom — slug товару на сайті.
// Новий товар на Prom допиши сюди, інакше його відгуки підуть лише в загальний рейтинг.
export const PROM_PRODUCT_SLUGS: Record<string, string> = {
  "2670296981": "oliya-sonyashnykova-rafinovana-1l",
  "2675000144": "oliya-sonyashnykova-rafinovana-3l",
  "2688489267": "oliya-sonyashnykova-rafinovana-4-5l",
  "2688535394": "oliya-sonyashnykova-rafinovana-5l",
  "2710038318": "oliya-sonyashnykova-rafinovana-10l",
  "2717846332": "oliya-sonyashnykova-holodnogo-presuvannya-1l",
  "2717833523": "oliya-sonyashnykova-holodnogo-presuvannya-3l",
  "2717801976": "oliya-sonyashnykova-holodnogo-presuvannya-5l",
};

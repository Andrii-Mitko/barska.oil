/** Дані з етикетки. Порожні поля в базі не зберігаємо і на сайті не показуємо. */
export interface ILabelInfo {
  composition?: string;
  netWeight?: string;
  nutrition?: string;
  shelfLife?: string;
  storage?: string;
  manufacturer?: string;
  standard?: string;
}

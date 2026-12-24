import { z } from "zod";

// Межа від помилки з зайвими нулями; реальні ціни значно нижчі
export const PRICE_MAX = 1_000_000;

/**
 * Ціна товару: обов'язкова й більша за 0.
 * Замовлення рахуються за ціною з бази, тож 0 ₴ означав би замовлення на 0 ₴.
 */
export const priceSchema = z.preprocess(
  // Порожнє поле — «вкажіть ціну», а не «має бути більшою за 0»
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.coerce
    .number({ error: "Вкажіть ціну" })
    .positive("Ціна має бути більшою за 0")
    .max(PRICE_MAX, "Перевірте ціну: забагато цифр"),
);

// Ціна, за якою товар можна продати (стара база могла зберегти 0)
export function isSellablePrice(price: unknown): price is number {
  return typeof price === "number" && Number.isFinite(price) && price > 0;
}

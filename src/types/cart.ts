export interface CartItem {
  productSlug: string;
  productName: string;
  pricePerUnit: number;
  quantity: number;
  image?: string;
  unit?: "шт" | "кг";
  weightKg?: number;
  volumeMl?: number;
}

/** Товар, який ще не поклали в кошик: кількість обирає покупець */
export type CartProduct = Omit<CartItem, "quantity">;

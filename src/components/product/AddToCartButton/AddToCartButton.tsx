"use client";

import { useAddToCart } from "@/hooks/useAddToCart";
import type { CartProduct } from "@/types/cart";
import styles from "./AddToCartButton.module.css";

interface AddToCartButtonProps {
  product: CartProduct;
}

export default function AddToCartButton({ product }: AddToCartButtonProps) {
  const { add, isAdded } = useAddToCart(product);
  const label = isAdded ? "Додано ✓" : "В кошик";

  return (
    <button
      type="button"
      className={styles.button}
      aria-label={`${label}: ${product.productName}`}
      onClick={() => add(1)}
    >
      {label}
    </button>
  );
}

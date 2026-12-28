"use client";

import { useState } from "react";
import { useAddToCart } from "@/hooks/useAddToCart";
import { ADD_TO_CART_ID } from "@/lib/cart/addToCartId";
import type { CartProduct } from "@/types/cart";
import styles from "./AddToCart.module.css";

interface AddToCartProps {
  product: CartProduct;
  inStock: boolean;
}

export default function AddToCart({ product, inStock }: AddToCartProps) {
  const { add, isAdded } = useAddToCart(product);
  const [quantity, setQuantity] = useState(1);
  const { pricePerUnit, unit = "шт" } = product;

  return (
    <div className={styles.wrapper}>
      <p className={styles.price}>
        {pricePerUnit} ₴<span className={styles.unit}>/{unit}</span>
      </p>

      {inStock ? (
        <>
          <div className={styles.controls} id={ADD_TO_CART_ID}>
            <div className={styles.quantity}>
              <button
                type="button"
                className={styles.quantityButton}
                aria-label="Зменшити кількість"
                onClick={() => setQuantity((qty) => Math.max(1, qty - 1))}
              >
                −
              </button>

              <span className={styles.quantityValue}>{quantity}</span>

              <button
                type="button"
                className={styles.quantityButton}
                aria-label="Збільшити кількість"
                onClick={() => setQuantity((qty) => qty + 1)}
              >
                +
              </button>
            </div>

            <button
              type="button"
              className={styles.addButton}
              onClick={() => add(quantity)}
            >
              {isAdded ? "Додано ✓" : "Додати в кошик"}
            </button>
          </div>

          <p className={styles.totalPrice}>
            Разом: <strong>{pricePerUnit * quantity} ₴</strong>
          </p>
        </>
      ) : (
        <>
          <p className={styles.outOfStock}>Товар тимчасово відсутній</p>

          <a href="tel:+380677407135" className={styles.outOfStockCall}>
            Уточнити появу за телефоном
          </a>
        </>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useAddToCart } from "@/hooks/useAddToCart";
import { ADD_TO_CART_ID } from "@/lib/cart/addToCartId";
import type { CartProduct } from "@/types/cart";
import styles from "./MobileCartBar.module.css";

interface MobileCartBarProps {
  product: CartProduct;
  inStock: boolean;
}

// Закріплена шапка сайту закриває верх екрана, тож кнопку під нею не видно
const HEADER_MARGIN = "-100px 0px 0px 0px";

/**
 * Панель «ціна + в кошик» внизу екрана телефона. З'являється, коли основної
 * кнопки не видно. Має бути останньою в <main>: там вона і зупиняється,
 * щоб не закривати підвал.
 */
export default function MobileCartBar({
  product,
  inStock,
}: MobileCartBarProps) {
  const { add, isAdded } = useAddToCart(product);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const mainButton = document.getElementById(ADD_TO_CART_ID);
    if (!mainButton) return;

    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(!entry.isIntersecting),
      { rootMargin: HEADER_MARGIN, threshold: 1 },
    );
    observer.observe(mainButton);

    return () => observer.disconnect();
  }, []);

  if (!inStock) return null;

  return (
    <div className={isVisible ? styles.bar : `${styles.bar} ${styles.hidden}`}>
      <div className={styles.text}>
        <span className={styles.name}>{product.productName}</span>
        <span className={styles.price}>
          {product.pricePerUnit} ₴/{product.unit ?? "шт"}
        </span>
      </div>

      <button type="button" className={styles.button} onClick={() => add(1)}>
        {isAdded ? "Додано ✓" : "В кошик"}
      </button>
    </div>
  );
}

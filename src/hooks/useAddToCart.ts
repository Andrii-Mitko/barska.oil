import { useEffect, useState } from "react";
import { useCart } from "@/context/CartContext";
import type { CartProduct } from "@/types/cart";

const ADDED_MESSAGE_MS = 2000;

/** Додає товар у кошик і на дві секунди вмикає позначку «Додано» */
export function useAddToCart(product: CartProduct) {
  const { addItem } = useCart();
  const [addedAt, setAddedAt] = useState<number | null>(null);

  useEffect(() => {
    if (addedAt === null) return;

    const timer = setTimeout(() => setAddedAt(null), ADDED_MESSAGE_MS);
    return () => clearTimeout(timer);
  }, [addedAt]);

  const add = (quantity: number) => {
    addItem({ ...product, quantity });
    setAddedAt(Date.now());
  };

  return { add, isAdded: addedAt !== null };
}

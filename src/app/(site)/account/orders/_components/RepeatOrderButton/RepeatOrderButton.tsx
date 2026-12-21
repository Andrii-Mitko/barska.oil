"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { useCart } from "@/context/CartContext";
import type { CartItem } from "@/types/cart";
import styles from "./RepeatOrderButton.module.css";

interface RepeatResponse {
  items: CartItem[];
  unavailable: string[];
}

function isRepeatResponse(data: unknown): data is RepeatResponse {
  return (
    typeof data === "object" &&
    data !== null &&
    "items" in data &&
    Array.isArray(data.items) &&
    "unavailable" in data &&
    Array.isArray(data.unavailable)
  );
}

interface RepeatOrderButtonProps {
  orderId: string;
}

export default function RepeatOrderButton({ orderId }: RepeatOrderButtonProps) {
  const router = useRouter();
  const { addItem } = useCart();
  const [isPending, setIsPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleClick = async () => {
    setIsPending(true);
    setMessage(null);

    try {
      const response = await fetch(`/api/account/orders/${orderId}/repeat`, {
        method: "POST",
      });
      const data: unknown = await response.json().catch(() => null);

      if (response.status === 401) {
        router.replace("/account/login?next=/account/orders");
        return;
      }

      if (!response.ok || !isRepeatResponse(data)) {
        setMessage("Не вдалося повторити замовлення. Спробуйте ще раз.");
        setIsPending(false);
        return;
      }

      if (data.items.length === 0) {
        setMessage("Цих товарів зараз немає в наявності.");
        setIsPending(false);
        return;
      }

      // Ціни — поточні, а не з минулого замовлення
      data.items.forEach((item) => addItem(item));

      if (data.unavailable.length > 0) {
        setMessage(
          `Додали в кошик. Немає в наявності: ${data.unavailable.join(", ")}.`,
        );
        setIsPending(false);
        return;
      }

      router.push("/cart");
    } catch {
      setMessage("Немає зв'язку із сервером.");
      setIsPending(false);
    }
  };

  const showCartLink = message?.startsWith("Додали");

  return (
    <div className={styles.wrapper}>
      <button
        type="button"
        className={styles.button}
        onClick={handleClick}
        disabled={isPending}
      >
        <RotateCcw size={16} aria-hidden="true" />
        {isPending ? "Додаємо..." : "Повторити замовлення"}
      </button>

      {message && (
        <p className={styles.message} role="status">
          {message}{" "}
          {showCartLink && (
            <button
              type="button"
              className={styles.cartLink}
              onClick={() => router.push("/cart")}
            >
              Перейти до кошика
            </button>
          )}
        </p>
      )}
    </div>
  );
}

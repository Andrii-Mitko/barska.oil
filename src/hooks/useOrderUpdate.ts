import { useState } from "react";
import { useRouter } from "next/navigation";
import { getAdminLoginUrl } from "@/lib/admin/loginUrl";
import type { OrderUpdateInput } from "@/validations/adminOrder.schema";

function readError(data: unknown): string | null {
  if (
    typeof data === "object" &&
    data !== null &&
    "error" in data &&
    typeof data.error === "string"
  ) {
    return data.error;
  }

  return null;
}

// Зберігає зміни замовлення й чесно показує помилку, якщо не вийшло
export function useOrderUpdate(orderId: string) {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const update = async (changes: OrderUpdateInput): Promise<boolean> => {
    setIsSaving(true);
    setError(null);

    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changes),
      });

      // Сесія закінчилась — на сторінку входу
      if (response.status === 401) {
        router.replace(getAdminLoginUrl());
        return false;
      }

      const data: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        setError(readError(data) ?? "Не вдалося зберегти. Спробуйте ще раз.");
        return false;
      }

      router.refresh();
      return true;
    } catch {
      setError("Немає зв'язку із сервером. Перевірте інтернет.");
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  return { update, isSaving, error };
}

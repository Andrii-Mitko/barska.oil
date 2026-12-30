import { useEffect, useState } from "react";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import {
  getTariffPrice,
  isVillage,
  type DeliveryPriceQuery,
} from "@/lib/delivery/deliveryPrice";
import { fetchDeliveryPrice } from "@/lib/novaPoshta/clientApi";
import type { NpDeliverySelection } from "@/types/novaPoshta";

const DEBOUNCE_MS = 400;

/**
 * Орієнтовна ціна доставки в обране місто. Одразу віддає суму за таблицею
 * тарифів, а щойно відповість Нова Пошта — її суму. Не відповіла — лишається
 * таблиця.
 */
export function useDeliveryPrice(
  { city, kind }: NpDeliverySelection,
  query: DeliveryPriceQuery | null,
): number | null {
  const requestKey =
    city && query
      ? new URLSearchParams({
          cityRef: city.cityRef,
          kind,
          weight: String(query.weightKg),
          sum: String(query.sum),
        }).toString()
      : "";
  const debouncedKey = useDebouncedValue(requestKey, DEBOUNCE_MS);
  const [answer, setAnswer] = useState<{ key: string; price: number }>();

  useEffect(() => {
    if (!debouncedKey) return;

    const controller = new AbortController();

    fetchDeliveryPrice(debouncedKey, controller.signal)
      .then((price) => setAnswer({ key: debouncedKey, price }))
      .catch(() => {
        // Нова Пошта або інтернет не відповіли: на екрані вже є сума з таблиці
      });

    return () => controller.abort();
  }, [debouncedKey]);

  if (!city || !query) return null;
  if (answer && answer.key === requestKey) return answer.price;

  return getTariffPrice(query, {
    kind,
    toVillage: isVillage(city),
  });
}

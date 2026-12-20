import type { OrderDelivery } from "@/types/order";

type DeliveryAddressParts = Pick<OrderDelivery, "cityName" | "warehouseName">;

export function formatDeliveryAddress(delivery: DeliveryAddressParts): string {
  return `Нова Пошта: ${delivery.cityName} — ${delivery.warehouseName}`;
}

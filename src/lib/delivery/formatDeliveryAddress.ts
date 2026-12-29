import { PICKUP_POINT } from "@/lib/shop/pickup";
import type { OrderDelivery } from "@/types/order";

type DeliveryAddressParts = Pick<OrderDelivery, "cityName" | "warehouseName">;

export const PICKUP_ADDRESS = `Самовивіз: ${PICKUP_POINT.address}`;

export function formatDeliveryAddress(delivery: DeliveryAddressParts): string {
  return `Нова Пошта: ${delivery.cityName} — ${delivery.warehouseName}`;
}

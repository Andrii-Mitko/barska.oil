import type { OrderStatus } from "@/types/order";

export const ORDER_STATUSES = [
  "new",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
] as const satisfies readonly OrderStatus[];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: "Нове",
  confirmed: "Підтверджене",
  shipped: "Відправлене",
  delivered: "Отримане",
  cancelled: "Скасоване",
  returned: "Повернення",
};

export const ORDER_STATUS_TAB_LABELS: Record<OrderStatus, string> = {
  new: "Нові",
  confirmed: "Підтверджені",
  shipped: "Відправлені",
  delivered: "Отримані",
  cancelled: "Скасовані",
  returned: "Повернення",
};

export function isOrderStatus(value: unknown): value is OrderStatus {
  return (
    typeof value === "string" &&
    (ORDER_STATUSES as readonly string[]).includes(value)
  );
}

// Як статус бачить покупець у кабінеті
export const CUSTOMER_ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: "Прийнято",
  confirmed: "Підтверджено",
  shipped: "Відправлено",
  delivered: "Отримано",
  cancelled: "Скасовано",
  returned: "Повернено",
};

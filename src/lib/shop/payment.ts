import type { DeliveryMethod, IOrder, PaymentMethod } from "@/types/order";

/**
 * Коли просимо передоплату за післяплатою: замовлення від цієї суми
 * або від цієї ваги. Вона покриває доставку, якщо посилку не заберуть.
 */
export const COD_PREPAYMENT = {
  minSum: 1000,
  minWeightKg: 30,
  amountFrom: 200,
};

// Комісія Нової Пошти за переказ грошей, її платить покупець.
// \u00a0 — нерозривний пробіл, щоб «20 ₴ + 2%» не рвалося між рядками
export const COD_FEE = "20\u00a0₴\u00a0+\u00a02% від суми";

export const DELIVERY_METHODS = [
  "nova_poshta",
  "pickup",
] as const satisfies readonly DeliveryMethod[];

export const PAYMENT_METHODS = [
  "cash_on_delivery",
  "bank_transfer",
  "cash_on_pickup",
  "card_on_pickup",
  "transfer_on_pickup",
] as const satisfies readonly PaymentMethod[];

export const PAYMENT_METHODS_BY_DELIVERY: Record<
  DeliveryMethod,
  readonly PaymentMethod[]
> = {
  nova_poshta: ["cash_on_delivery", "bank_transfer"],
  pickup: [
    "cash_on_pickup",
    "card_on_pickup",
    "transfer_on_pickup",
    "bank_transfer",
  ],
};

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cash_on_delivery: "Післяплата",
  bank_transfer: "Передоплата на рахунок",
  cash_on_pickup: "Готівкою на місці",
  card_on_pickup: "Карткою на місці",
  transfer_on_pickup: "Переказ на рахунок на місці",
};

type OrderPayment = Pick<
  IOrder,
  "deliveryMethod" | "paymentMethod" | "prepaymentFrom"
>;

export function isPaymentAllowed(
  deliveryMethod: DeliveryMethod,
  paymentMethod: PaymentMethod,
): boolean {
  return PAYMENT_METHODS_BY_DELIVERY[deliveryMethod].includes(paymentMethod);
}

/** Передоплата «від», у гривнях. undefined — не потрібна */
export function getPrepaymentFrom(
  paymentMethod: PaymentMethod,
  { totalSum, weightKg }: { totalSum: number; weightKg: number },
): number | undefined {
  if (paymentMethod !== "cash_on_delivery") return undefined;

  const isLarge =
    totalSum >= COD_PREPAYMENT.minSum || weightKg >= COD_PREPAYMENT.minWeightKg;

  return isLarge ? COD_PREPAYMENT.amountFrom : undefined;
}

/** «Післяплата, передоплата від 200 ₴». null — старе замовлення без вибору */
export function formatPayment({
  paymentMethod,
  prepaymentFrom,
}: OrderPayment): string | null {
  if (!paymentMethod) return null;

  const label = PAYMENT_LABELS[paymentMethod];
  return prepaymentFrom
    ? `${label}, передоплата від ${prepaymentFrom} ₴`
    : label;
}

/** Що буде після замовлення: сторінка «Замовлення прийнято» і лист */
export function getNextStepText({
  deliveryMethod,
  paymentMethod,
  prepaymentFrom,
}: OrderPayment): string {
  const call = "Ми зателефонуємо, щоб підтвердити замовлення";

  if (deliveryMethod === "pickup") {
    return paymentMethod === "bank_transfer"
      ? `${call}, повідомимо реквізити для оплати та скажемо, коли його можна забрати.`
      : `${call}, і скажемо, коли його можна забрати.`;
  }

  if (paymentMethod === "cash_on_delivery") {
    return prepaymentFrom
      ? `${call}, і повідомимо реквізити для передоплати від ${prepaymentFrom} ₴. Решту сплатите, коли отримаєте посилку.`
      : `${call}. Оплатите його, коли отримаєте посилку.`;
  }

  return `${call}, і повідомимо реквізити для оплати.`;
}

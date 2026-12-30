import type { NpSettlement, WarehouseKind } from "@/types/novaPoshta";

/**
 * Тарифи Нової Пошти з м. Бар між відділеннями, грн (звірено з їхнім API 30.12.2026).
 * З них показуємо суму одразу, а в кошику її уточнює сама Нова Пошта.
 * Змінила тарифи — онови числа тут.
 */
const NP_TARIFFS = {
  tiers: [
    { maxKg: 2, price: 90 },
    { maxKg: 10, price: 135 },
    { maxKg: 30, price: 200 },
  ],
  postomatExtra: 10,
  // Селище або село
  villageExtra: 30,
  // Дорожче за цю суму — ще й відсоток від вартості замовлення
  freeDeclaredSum: 500,
  declaredPercent: 0.5,
};

const PARCEL_MAX_KG = 30;
// Важче рахуємо з покупцем телефоном
export const MAX_ESTIMATED_KG = 100;

const SUM_STEP = 100;

export interface DeliveryPriceQuery {
  weightKg: number;
  sum: number;
}

/**
 * Округлює вагу й суму вгору: ціна від цього майже не міняється, а однакових
 * запитів до Нової Пошти стає більше, і відповідь береться з кешу.
 * null — вага невідома або завелика, суму не показуємо
 */
export function getDeliveryPriceQuery(
  weightKg: number,
  sum: number,
): DeliveryPriceQuery | null {
  if (!(weightKg > 0) || weightKg > MAX_ESTIMATED_KG) return null;

  return {
    weightKg: Math.ceil(weightKg),
    sum: Math.max(
      NP_TARIFFS.freeDeclaredSum,
      Math.ceil(sum / SUM_STEP) * SUM_STEP,
    ),
  };
}

/** Одне місце — до 30 кг: замовлення на 45 кг їде двома посилками, 30 і 15 кг */
export function splitIntoParcels(weightKg: number): number[] {
  const fullParcels = Math.floor(weightKg / PARCEL_MAX_KG);
  const rest = weightKg - fullParcels * PARCEL_MAX_KG;

  return [
    ...Array.from({ length: fullParcels }, () => PARCEL_MAX_KG),
    ...(rest > 0 ? [rest] : []),
  ];
}

export function isVillage({ label }: Pick<NpSettlement, "label">): boolean {
  return !label.startsWith("м.");
}

/** Орієнтовна ціна за таблицею, без запиту до Нової Пошти */
export function getTariffPrice(
  { weightKg, sum }: DeliveryPriceQuery,
  {
    kind = "branch",
    toVillage = false,
  }: {
    kind?: WarehouseKind;
    toVillage?: boolean;
  } = {},
): number {
  const { tiers, freeDeclaredSum, declaredPercent } = NP_TARIFFS;
  const parcelsPrice = splitIntoParcels(weightKg).reduce(
    (total, parcelKg) =>
      total + (tiers.find(({ maxKg }) => parcelKg <= maxKg)?.price ?? 0),
    0,
  );

  return Math.round(
    parcelsPrice +
      (kind === "postomat" ? NP_TARIFFS.postomatExtra : 0) +
      (toVillage ? NP_TARIFFS.villageExtra : 0) +
      (sum > freeDeclaredSum ? (sum * declaredPercent) / 100 : 0),
  );
}

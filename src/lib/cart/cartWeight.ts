import type { CartItem } from "@/types/cart";
import type { NpWarehouse } from "@/types/novaPoshta";

// Олія ~0,92 кг/л, разом з пляшкою рахуємо 1 кг на літр
const KG_PER_LITRE_WITH_BOTTLE = 1;

// Поштомати й малі пункти (НП пише «до 10 кг» і менше) — не більше 9 кг.
// Решта відділень приймає будь-яку вагу: НП розіб'є на кілька посилок.
const SMALL_POINT_MAX_WEIGHT_KG = 9;
const SMALL_POINT_NP_LIMIT_KG = 10;

type WeighedItem = Pick<
  CartItem,
  "quantity" | "unit" | "weightKg" | "volumeMl"
>;

// Оцінка ваги для обмеження поштоматів, малих пунктів і передоплати.
// Товари без відомої ваги (старі кошики) не враховуються.
export function estimateCartWeightKg(items: WeighedItem[]): number {
  return items.reduce((sum, item) => {
    if (item.unit === "кг") {
      return sum + item.quantity;
    }

    if (item.weightKg) {
      return sum + item.weightKg * item.quantity;
    }

    if (item.volumeMl) {
      return (
        sum + (item.volumeMl / 1000) * KG_PER_LITRE_WITH_BOTTLE * item.quantity
      );
    }

    return sum;
  }, 0);
}

function getMaxWeightKg(
  warehouse: Pick<NpWarehouse, "kind" | "maxWeightKg">,
): number | null {
  const isSmallPoint =
    warehouse.maxWeightKg !== null &&
    warehouse.maxWeightKg <= SMALL_POINT_NP_LIMIT_KG;

  if (warehouse.kind !== "postomat" && !isSmallPoint) {
    return null;
  }

  return Math.min(
    SMALL_POINT_MAX_WEIGHT_KG,
    warehouse.maxWeightKg ?? SMALL_POINT_MAX_WEIGHT_KG,
  );
}

export function getWarehouseWeightProblem(
  warehouse: Pick<NpWarehouse, "kind" | "maxWeightKg">,
  cartWeightKg: number,
): string | null {
  const maxWeightKg = getMaxWeightKg(warehouse);

  if (maxWeightKg === null || cartWeightKg <= maxWeightKg) {
    return null;
  }

  return warehouse.kind === "postomat"
    ? "Таке замовлення не поміститься в поштомат — оберіть відділення"
    : "Таке замовлення завелике для цього пункту — оберіть інше відділення";
}

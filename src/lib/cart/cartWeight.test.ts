import { describe, expect, it } from "vitest";
import { estimateCartWeightKg, getWarehouseWeightProblem } from "@/lib/cart/cartWeight";
import type { CartItem } from "@/types/cart";

function cartItem(overrides: Partial<CartItem>): CartItem {
  return {
    productSlug: "item",
    productName: "Товар",
    pricePerUnit: 100,
    quantity: 1,
    ...overrides,
  };
}

describe("estimateCartWeightKg", () => {
  it("рахує олію за літрами, макуху за кг, комбікорм за вагою мішка", () => {
    const weight = estimateCartWeightKg([
      cartItem({ volumeMl: 5000, quantity: 2 }),
      cartItem({ unit: "кг", quantity: 3 }),
      cartItem({ weightKg: 25 }),
    ]);

    expect(weight).toBe(38);
  });

  it("не враховує товари без відомої ваги", () => {
    expect(estimateCartWeightKg([cartItem({})])).toBe(0);
  });
});

describe("getWarehouseWeightProblem", () => {
  it("звичайне відділення приймає будь-яку вагу", () => {
    expect(getWarehouseWeightProblem({ kind: "branch", maxWeightKg: null }, 200)).toBeNull();
    expect(getWarehouseWeightProblem({ kind: "branch", maxWeightKg: 30 }, 200)).toBeNull();
  });

  it("поштомат приймає до 9 кг", () => {
    const postomat = { kind: "postomat", maxWeightKg: 20 } as const;

    expect(getWarehouseWeightProblem(postomat, 9)).toBeNull();
    expect(getWarehouseWeightProblem(postomat, 9.5)).toContain("поштомат");
  });

  it("малий пункт «до 10 кг» теж обмежено 9 кг", () => {
    const smallPoint = { kind: "branch", maxWeightKg: 10 } as const;

    expect(getWarehouseWeightProblem(smallPoint, 9)).toBeNull();
    expect(getWarehouseWeightProblem(smallPoint, 9.5)).toContain("завелике");
  });

  it("якщо Нова Пошта дозволяє менше 9 кг, діє її обмеження", () => {
    expect(getWarehouseWeightProblem({ kind: "branch", maxWeightKg: 5 }, 6)).not.toBeNull();
  });
});

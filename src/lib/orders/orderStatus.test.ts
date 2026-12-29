import { describe, expect, it } from "vitest";
import {
  getCustomerOrderStatusLabel,
  getOrderStatusLabel,
} from "@/lib/orders/orderStatus";

describe("назви статусів", () => {
  it("самовивіз готовий до видачі, а не відправлений", () => {
    expect(getOrderStatusLabel("shipped", "pickup")).toBe("Готове до видачі");
    expect(getCustomerOrderStatusLabel("shipped", "pickup")).toBe(
      "Можна забирати",
    );
  });

  it("Нова Пошта і старі замовлення — як раніше", () => {
    expect(getOrderStatusLabel("shipped", "nova_poshta")).toBe("Відправлене");
    expect(getOrderStatusLabel("shipped")).toBe("Відправлене");
    expect(getCustomerOrderStatusLabel("shipped")).toBe("Відправлено");
  });
});

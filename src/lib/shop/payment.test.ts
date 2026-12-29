import { describe, expect, it } from "vitest";
import {
  formatPayment,
  getNextStepText,
  getPrepaymentFrom,
  isPaymentAllowed,
} from "@/lib/shop/payment";

describe("isPaymentAllowed", () => {
  it("післяплата — лише для Нової Пошти", () => {
    expect(isPaymentAllowed("nova_poshta", "cash_on_delivery")).toBe(true);
    expect(isPaymentAllowed("pickup", "cash_on_delivery")).toBe(false);
  });

  it("оплата на місці — лише для самовивозу", () => {
    expect(isPaymentAllowed("pickup", "cash_on_pickup")).toBe(true);
    expect(isPaymentAllowed("pickup", "card_on_pickup")).toBe(true);
    expect(isPaymentAllowed("pickup", "transfer_on_pickup")).toBe(true);
    expect(isPaymentAllowed("nova_poshta", "cash_on_pickup")).toBe(false);
    expect(isPaymentAllowed("nova_poshta", "card_on_pickup")).toBe(false);
    expect(isPaymentAllowed("nova_poshta", "transfer_on_pickup")).toBe(false);
  });

  it("на рахунок можна завжди", () => {
    expect(isPaymentAllowed("nova_poshta", "bank_transfer")).toBe(true);
    expect(isPaymentAllowed("pickup", "bank_transfer")).toBe(true);
  });
});

describe("getPrepaymentFrom", () => {
  it("невелике замовлення з післяплатою — без передоплати", () => {
    expect(
      getPrepaymentFrom("cash_on_delivery", { totalSum: 999.99, weightKg: 29 }),
    ).toBeUndefined();
  });

  it("просить передоплату від 1000 ₴ або від 30 кг", () => {
    expect(
      getPrepaymentFrom("cash_on_delivery", { totalSum: 1000, weightKg: 5 }),
    ).toBe(200);
    expect(
      getPrepaymentFrom("cash_on_delivery", { totalSum: 375, weightKg: 30 }),
    ).toBe(200);
  });

  it("для інших способів оплати передоплати немає", () => {
    expect(
      getPrepaymentFrom("bank_transfer", { totalSum: 5000, weightKg: 100 }),
    ).toBeUndefined();
    expect(
      getPrepaymentFrom("cash_on_pickup", { totalSum: 5000, weightKg: 100 }),
    ).toBeUndefined();
  });
});

describe("formatPayment", () => {
  it("додає передоплату, якщо вона є", () => {
    expect(formatPayment({ paymentMethod: "cash_on_delivery" })).toBe(
      "Післяплата",
    );
    expect(
      formatPayment({ paymentMethod: "cash_on_delivery", prepaymentFrom: 200 }),
    ).toBe("Післяплата, передоплата від 200 ₴");
  });

  it("у старих замовлень способу оплати немає", () => {
    expect(formatPayment({})).toBeNull();
  });
});

describe("getNextStepText", () => {
  it("реквізити обіцяє лише тим, хто платить на рахунок", () => {
    expect(getNextStepText({ paymentMethod: "bank_transfer" })).toContain(
      "реквізити для оплати",
    );
    expect(
      getNextStepText({
        paymentMethod: "cash_on_delivery",
        prepaymentFrom: 200,
      }),
    ).toContain("реквізити для передоплати від 200 ₴");
    expect(
      getNextStepText({ paymentMethod: "cash_on_delivery" }),
    ).not.toContain("реквізити");
    expect(
      getNextStepText({
        deliveryMethod: "pickup",
        paymentMethod: "cash_on_pickup",
      }),
    ).not.toContain("реквізити");
  });

  it("для самовивозу каже, коли забрати", () => {
    expect(
      getNextStepText({
        deliveryMethod: "pickup",
        paymentMethod: "bank_transfer",
      }),
    ).toContain("коли його можна забрати");
  });

  it("старе замовлення без вибору — передоплата, як і було", () => {
    expect(getNextStepText({})).toContain("реквізити для оплати");
  });
});

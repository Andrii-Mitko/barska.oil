import { describe, expect, it } from "vitest";
import { orderSchema } from "@/validations/order.schema";

const validOrder = {
  customerName: "Іван Петренко",
  phone: "067 740 71 35",
  deliveryMethod: "nova_poshta",
  paymentMethod: "cash_on_delivery",
  delivery: {
    cityRef: "8d5a980d-391c-11dd-90d9-001a92567626",
    cityName: "Бар",
    warehouseRef: "1ec09d88-e1c2-11e3-8c4a-0050568002cf",
    warehouseNumber: "1",
    warehouseName: "Відділення №1",
    warehouseKind: "branch",
  },
  items: [{ productSlug: "oliya-5l", quantity: 2 }],
};

describe("orderSchema", () => {
  it("приймає правильне замовлення і приводить телефон до +380", () => {
    const result = orderSchema.safeParse(validOrder);

    expect(result.success).toBe(true);
    expect(result.data?.phone).toBe("+380677407135");
  });

  it.each(["0677407135", "(067) 740-71-35", "380677407135", "+380677407135", "80677407135"])(
    "розуміє телефон у форматі %s",
    (phone) => {
      const result = orderSchema.safeParse({ ...validOrder, phone });

      expect(result.data?.phone).toBe("+380677407135");
    },
  );

  it.each(["", "12345", "+48123456789", "067 740 71"])(
    "відхиляє телефон «%s»",
    (phone) => {
      expect(orderSchema.safeParse({ ...validOrder, phone }).success).toBe(false);
    },
  );

  it("відкидає ціну, яку прислав браузер", () => {
    const result = orderSchema.safeParse({
      ...validOrder,
      items: [{ productSlug: "oliya-5l", quantity: 2, pricePerUnit: 1 }],
    });

    expect(result.data?.items[0]).toEqual({ productSlug: "oliya-5l", quantity: 2 });
  });

  it.each([0, -1, 1.5, 1001])("відхиляє кількість %s", (quantity) => {
    const result = orderSchema.safeParse({
      ...validOrder,
      items: [{ productSlug: "oliya-5l", quantity }],
    });

    expect(result.success).toBe(false);
  });

  it("перетворює кількість-рядок на число", () => {
    const result = orderSchema.safeParse({
      ...validOrder,
      items: [{ productSlug: "oliya-5l", quantity: "3" }],
    });

    expect(result.data?.items[0].quantity).toBe(3);
  });

  it("відхиляє порожній кошик і понад 50 позицій", () => {
    const tooMany = Array.from({ length: 51 }, (_, index) => ({
      productSlug: `product-${index}`,
      quantity: 1,
    }));

    expect(orderSchema.safeParse({ ...validOrder, items: [] }).success).toBe(false);
    expect(orderSchema.safeParse({ ...validOrder, items: tooMany }).success).toBe(false);
  });

  it("обмежує коментар 500 символами", () => {
    const ok = orderSchema.safeParse({ ...validOrder, customerComment: "а".repeat(500) });
    const tooLong = orderSchema.safeParse({ ...validOrder, customerComment: "а".repeat(501) });

    expect(ok.success).toBe(true);
    expect(tooLong.success).toBe(false);
  });

  it("відхиляє відділення не з довідника Нової Пошти", () => {
    const result = orderSchema.safeParse({
      ...validOrder,
      delivery: { ...validOrder.delivery, warehouseRef: "not-a-ref" },
    });

    expect(result.success).toBe(false);
  });

  it("вимагає відділення для Нової Пошти", () => {
    const result = orderSchema.safeParse({
      ...validOrder,
      delivery: undefined,
    });

    expect(result.success).toBe(false);
  });

  it("приймає самовивіз без відділення", () => {
    const result = orderSchema.safeParse({
      ...validOrder,
      deliveryMethod: "pickup",
      paymentMethod: "cash_on_pickup",
      delivery: undefined,
    });

    expect(result.success).toBe(true);
  });

  it.each([
    ["pickup", "cash_on_delivery"],
    ["nova_poshta", "cash_on_pickup"],
    ["nova_poshta", "card_on_pickup"],
    ["nova_poshta", "transfer_on_pickup"],
    ["nova_poshta", "bitcoin"],
    ["drone", "bank_transfer"],
  ])("відхиляє доставку %s з оплатою %s", (deliveryMethod, paymentMethod) => {
    const result = orderSchema.safeParse({
      ...validOrder,
      deliveryMethod,
      paymentMethod,
    });

    expect(result.success).toBe(false);
  });

  it("замовлення зі старої сторінки кошика — Нова Пошта і передоплата", () => {
    const result = orderSchema.safeParse({
      ...validOrder,
      deliveryMethod: undefined,
      paymentMethod: undefined,
    });

    expect(result.data).toMatchObject({
      deliveryMethod: "nova_poshta",
      paymentMethod: "bank_transfer",
    });
  });

  it("вимагає ім'я щонайменше з 2 літер", () => {
    expect(orderSchema.safeParse({ ...validOrder, customerName: "І" }).success).toBe(false);
  });
});

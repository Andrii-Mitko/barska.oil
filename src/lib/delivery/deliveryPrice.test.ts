import { describe, expect, it } from "vitest";
import {
  getDeliveryPriceQuery,
  getTariffPrice,
  isVillage,
  splitIntoParcels,
} from "@/lib/delivery/deliveryPrice";

const SMALL_SUM = 500;

describe("splitIntoParcels", () => {
  it.each([
    [5, [5]],
    [30, [30]],
    [45, [30, 15]],
    [60, [30, 30]],
    [100, [30, 30, 30, 10]],
  ])("%s кг", (weightKg, parcels) => {
    expect(splitIntoParcels(weightKg)).toEqual(parcels);
  });
});

describe("getTariffPrice", () => {
  // Відповіді API Нової Пошти для посилок з м. Бар, 30.12.2026
  it.each([
    [1, 90],
    [2, 90],
    [3, 135],
    [10, 135],
    [11, 200],
    [30, 200],
    [32, 290],
    [35, 335],
    [45, 400],
    [60, 400],
    [62, 490],
  ])("%s кг у місто — %s ₴", (weightKg, price) => {
    expect(getTariffPrice({ weightKg, sum: SMALL_SUM })).toBe(price);
  });

  it("поштомат на 10 ₴ дорожчий, село — на 30 ₴", () => {
    const query = { weightKg: 5, sum: SMALL_SUM };

    expect(getTariffPrice(query, { kind: "postomat" })).toBe(145);
    expect(getTariffPrice(query, { toVillage: true })).toBe(165);
    expect(getTariffPrice(query, { kind: "postomat", toVillage: true })).toBe(
      175,
    );
    expect(
      getTariffPrice({ weightKg: 60, sum: SMALL_SUM }, { toVillage: true }),
    ).toBe(430);
  });

  it("дорожче за 500 ₴ — ще 0,5% від вартості", () => {
    expect(getTariffPrice({ weightKg: 5, sum: 1000 })).toBe(140);
    expect(getTariffPrice({ weightKg: 5, sum: 3000 })).toBe(150);
  });
});

describe("getDeliveryPriceQuery", () => {
  it("округлює вагу до кілограма, а суму до сотні вгору", () => {
    expect(getDeliveryPriceQuery(4.5, 315)).toEqual({ weightKg: 5, sum: 500 });
    expect(getDeliveryPriceQuery(10, 701)).toEqual({ weightKg: 10, sum: 800 });
  });

  it("без ваги або понад 100 кг суму не вигадує", () => {
    expect(getDeliveryPriceQuery(0, 350)).toBeNull();
    expect(getDeliveryPriceQuery(Number.NaN, 350)).toBeNull();
    expect(getDeliveryPriceQuery(101, 5000)).toBeNull();
  });
});

describe("isVillage", () => {
  it.each([
    ["м. Бар, Жмеринський р-н, Вінницька обл.", false],
    ["смт Іванків, Вишгородський р-н, Київська обл.", true],
    ["с-ще Бар, Барський р-н, Вінницька обл.", true],
    ["с. Чернятин, Жмеринський р-н, Вінницька обл.", true],
  ])("%s", (label, expected) => {
    expect(isVillage({ label })).toBe(expected);
  });
});

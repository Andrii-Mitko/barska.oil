import { describe, expect, it } from "vitest";
import {
  getTrackingTone,
  isArrivedCode,
  orderStatusFromTracking,
} from "@/lib/orders/trackingStatus";

describe("статуси Нової Пошти", () => {
  it.each([9, 10, 11, 106])("код %s — посилку отримали", (code) => {
    expect(orderStatusFromTracking(code)).toBe("delivered");
  });

  it.each([102, 103, 108])("код %s — повернення", (code) => {
    expect(orderStatusFromTracking(code)).toBe("returned");
  });

  it.each([1, 4, 5, 7, 8, 41])("код %s статус замовлення не змінює", (code) => {
    expect(orderStatusFromTracking(code)).toBeNull();
  });

  it("коди 7 і 8 — посилка у відділенні", () => {
    expect(isArrivedCode(7)).toBe(true);
    expect(isArrivedCode(8)).toBe(true);
    expect(isArrivedCode(9)).toBe(false);
  });

  it("проблемні коди позначає червоним", () => {
    expect(getTrackingTone(3)).toBe("problem");
    expect(getTrackingTone(102)).toBe("problem");
    expect(getTrackingTone(5)).toBe("progress");
  });
});

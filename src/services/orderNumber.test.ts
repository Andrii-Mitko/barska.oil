import { describe, expect, it, vi } from "vitest";
import { getNextOrderNumber } from "@/services/orderNumber";

const counter = vi.hoisted(() => ({ findOneAndUpdate: vi.fn() }));

vi.mock("@/models/Counter", () => ({ Counter: counter }));

function leanResult<T>(value: T) {
  return { lean: () => Promise.resolve(value) };
}

describe("getNextOrderNumber", () => {
  it("перше замовлення отримує №1001", async () => {
    counter.findOneAndUpdate.mockReturnValue(leanResult({ _id: "order", seq: 1 }));

    expect(await getNextOrderNumber()).toBe(1001);
  });

  it("бере номер з атомарного лічильника", async () => {
    counter.findOneAndUpdate.mockReturnValue(leanResult({ _id: "order", seq: 42 }));

    expect(await getNextOrderNumber()).toBe(1042);
    expect(counter.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: "order" },
      { $inc: { seq: 1 } },
      expect.objectContaining({ upsert: true }),
    );
  });

  it("падає, якщо лічильник не повернувся", async () => {
    counter.findOneAndUpdate.mockReturnValue(leanResult(null));

    await expect(getNextOrderNumber()).rejects.toThrow();
  });
});

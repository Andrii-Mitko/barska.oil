import { describe, expect, it, vi } from "vitest";
import {
  DeliveryValidationError,
  resolveDelivery,
  verifyDelivery,
} from "@/services/orderDelivery";
import type { NpWarehouse } from "@/types/novaPoshta";
import type { DeliveryInput } from "@/validations/checkout.schema";

const np = vi.hoisted(() => ({ getWarehouseByRef: vi.fn() }));

vi.mock("@/services/novaPoshta", () => np);

const CITY_REF = "8d5a980d-391c-11dd-90d9-001a92567626";
const WAREHOUSE_REF = "1ec09d88-e1c2-11e3-8c4a-0050568002cf";

const formInput: DeliveryInput = {
  cityRef: CITY_REF,
  cityName: "Бар",
  warehouseRef: WAREHOUSE_REF,
  warehouseNumber: "999",
  warehouseName: "Назва з браузера",
  warehouseKind: "branch",
};

const npWarehouse: NpWarehouse = {
  ref: WAREHOUSE_REF,
  cityRef: CITY_REF,
  number: "1",
  kind: "branch",
  name: "Відділення №1: вул. Соборна, 1",
  shortAddress: "Бар, вул. Соборна, 1",
  maxWeightKg: null,
};

describe("verifyDelivery", () => {
  it("бере назву і номер відділення з Нової Пошти, а не з форми", async () => {
    np.getWarehouseByRef.mockResolvedValue(npWarehouse);

    const delivery = await verifyDelivery(formInput);

    expect(delivery).toEqual({
      provider: "nova_poshta",
      cityRef: CITY_REF,
      cityName: "Бар",
      warehouseRef: WAREHOUSE_REF,
      warehouseNumber: "1",
      warehouseName: "Відділення №1: вул. Соборна, 1",
      warehouseKind: "branch",
    });
  });

  it("відхиляє відділення з іншого міста", async () => {
    np.getWarehouseByRef.mockResolvedValue({
      ...npWarehouse,
      cityRef: "00000000-0000-0000-0000-000000000000",
    });

    await expect(verifyDelivery(formInput)).rejects.toBeInstanceOf(
      DeliveryValidationError,
    );
  });

  it("відхиляє відділення, якого вже немає", async () => {
    np.getWarehouseByRef.mockResolvedValue(null);

    await expect(verifyDelivery(formInput)).rejects.toBeInstanceOf(
      DeliveryValidationError,
    );
  });

  it("не втрачає замовлення, коли Нова Пошта недоступна", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    np.getWarehouseByRef.mockRejectedValue(new Error("timeout"));

    const delivery = await verifyDelivery(formInput);

    expect(delivery).toEqual({ provider: "nova_poshta", ...formInput });
  });
});

describe("resolveDelivery", () => {
  it("для самовивозу дає адресу магазину і не питає Нову Пошту", async () => {
    np.getWarehouseByRef.mockClear();

    // Навіть якщо відділення прийшло разом із самовивозом
    expect(await resolveDelivery("pickup", formInput)).toEqual({
      deliveryAddress: "Самовивіз: м. Бар, вул. Бони Сфорци, 8",
    });
    expect(np.getWarehouseByRef).not.toHaveBeenCalled();
  });

  it("для Нової Пошти повертає відділення і рядок адреси", async () => {
    np.getWarehouseByRef.mockResolvedValue(npWarehouse);

    const result = await resolveDelivery("nova_poshta", formInput);

    expect(result.delivery?.warehouseNumber).toBe("1");
    expect(result.deliveryAddress).toBe(
      "Нова Пошта: Бар — Відділення №1: вул. Соборна, 1",
    );
  });

  it("Нова Пошта без відділення — помилка", async () => {
    await expect(
      resolveDelivery("nova_poshta", undefined),
    ).rejects.toBeInstanceOf(DeliveryValidationError);
  });
});

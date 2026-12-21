import { z } from "zod";
import { warehouseKindSchema } from "@/validations/novaPoshta.schema";
import type { NpDeliverySelection } from "@/types/novaPoshta";
import type { DeliveryInput } from "@/validations/checkout.schema";

const STORAGE_KEY = "barska-oliya-delivery";

export const EMPTY_DELIVERY: NpDeliverySelection = {
  city: null,
  kind: "branch",
  warehouse: null,
};

export const deliverySelectionSchema = z.object({
  city: z
    .object({
      cityRef: z.string(),
      name: z.string(),
      label: z.string(),
      warehousesCount: z.number(),
    })
    .nullable(),
  kind: warehouseKindSchema,
  warehouse: z
    .object({
      ref: z.string(),
      cityRef: z.string(),
      number: z.string(),
      kind: warehouseKindSchema,
      name: z.string(),
      shortAddress: z.string(),
      maxWeightKg: z.number().nullable(),
    })
    .nullable(),
});

// Покупець без акаунта: пам'ятаємо його вибір у браузері
export function readSavedDelivery(): NpDeliverySelection {
  if (typeof window === "undefined") return EMPTY_DELIVERY;

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return EMPTY_DELIVERY;

    const parsed = deliverySelectionSchema.safeParse(JSON.parse(stored));
    return parsed.success ? parsed.data : EMPTY_DELIVERY;
  } catch {
    return EMPTY_DELIVERY;
  }
}

export function saveDelivery(selection: NpDeliverySelection): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(selection));
  } catch {
    // Приватний режим або переповнене сховище — просто не запам'ятаємо
  }
}

export function toDeliveryInput(selection: NpDeliverySelection): DeliveryInput {
  return {
    cityRef: selection.city?.cityRef ?? "",
    cityName: selection.city?.label ?? "",
    warehouseRef: selection.warehouse?.ref ?? "",
    warehouseNumber: selection.warehouse?.number ?? "",
    warehouseName: selection.warehouse?.name ?? "",
    warehouseKind: selection.kind,
  };
}

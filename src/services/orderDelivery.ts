import { getWarehouseByRef } from "@/services/novaPoshta";
import {
  PICKUP_ADDRESS,
  formatDeliveryAddress,
} from "@/lib/delivery/formatDeliveryAddress";
import type { DeliveryMethod, OrderDelivery } from "@/types/order";
import type { NpWarehouse } from "@/types/novaPoshta";
import type { DeliveryInput } from "@/validations/checkout.schema";

export class DeliveryValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DeliveryValidationError";
  }
}

/**
 * Перевіряє відділення через API Нової Пошти і бере його назву та номер звідти.
 * Якщо НП не відповідає — замовлення не втрачаємо, зберігаємо дані з форми.
 */
export async function verifyDelivery(
  input: DeliveryInput,
): Promise<OrderDelivery> {
  let warehouse: NpWarehouse | null;

  try {
    warehouse = await getWarehouseByRef(input.warehouseRef);
  } catch (error) {
    console.error("Nova Poshta недоступна, відділення не перевірено:", error);

    return {
      provider: "nova_poshta",
      ...input,
    };
  }

  if (!warehouse || warehouse.cityRef !== input.cityRef) {
    throw new DeliveryValidationError(
      "Це відділення не знайдено або воно вже не працює. Оберіть, будь ласка, інше.",
    );
  }

  return {
    provider: "nova_poshta",
    cityRef: warehouse.cityRef,
    cityName: input.cityName,
    warehouseRef: warehouse.ref,
    warehouseNumber: warehouse.number,
    warehouseName: warehouse.name,
    warehouseKind: warehouse.kind,
  };
}

interface ResolvedDelivery {
  // Для самовивозу відділення немає
  delivery?: OrderDelivery;
  deliveryAddress: string;
}

export async function resolveDelivery(
  method: DeliveryMethod,
  input: DeliveryInput | undefined,
): Promise<ResolvedDelivery> {
  if (method === "pickup") {
    return { deliveryAddress: PICKUP_ADDRESS };
  }

  if (!input) {
    throw new DeliveryValidationError("Оберіть відділення або поштомат.");
  }

  const delivery = await verifyDelivery(input);
  return { delivery, deliveryAddress: formatDeliveryAddress(delivery) };
}

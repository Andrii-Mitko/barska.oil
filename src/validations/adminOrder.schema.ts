import { z } from "zod";
import { ORDER_STATUSES } from "@/lib/orders/orderStatus";

const TTN_REGEX = /^\d{14}$/;

export const orderUpdateSchema = z
  .object({
    status: z.enum(ORDER_STATUSES).optional(),
    // Порожній рядок — прибрати ТТН із замовлення
    ttn: z
      .string()
      .transform((value) => value.replace(/\s/g, ""))
      .refine(
        (value) => value === "" || TTN_REGEX.test(value),
        "ТТН Нової Пошти — це 14 цифр",
      )
      .optional(),
    managerComment: z
      .string()
      .trim()
      .max(1000, "Коментар — до 1000 символів")
      .optional(),
  })
  .refine(
    (data) =>
      data.status !== undefined ||
      data.ttn !== undefined ||
      data.managerComment !== undefined,
    "Немає змін для збереження",
  );

export type OrderUpdateInput = z.input<typeof orderUpdateSchema>;
export type OrderUpdate = z.output<typeof orderUpdateSchema>;

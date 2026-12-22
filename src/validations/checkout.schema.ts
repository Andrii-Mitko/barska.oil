import { z } from "zod";
import { phoneSchema } from "@/validations/phone.schema";
import {
  npRefSchema,
  warehouseKindSchema,
} from "@/validations/novaPoshta.schema";

export const CUSTOMER_COMMENT_MAX = 500;

export const deliverySchema = z.object({
  cityRef: npRefSchema("Оберіть населений пункт зі списку"),
  cityName: z.string().trim().max(200),
  warehouseRef: npRefSchema("Оберіть відділення або поштомат зі списку"),
  warehouseNumber: z.string().trim().max(20),
  warehouseName: z.string().trim().max(300),
  warehouseKind: warehouseKindSchema,
});

export const checkoutSchema = z.object({
  customerName: z.string().trim().min(2, "Введіть ім'я та прізвище"),
  phone: phoneSchema,
  delivery: deliverySchema,
  customerComment: z
    .string()
    .trim()
    .max(CUSTOMER_COMMENT_MAX, `Коментар — до ${CUSTOMER_COMMENT_MAX} символів`)
    .optional(),
  // Поле-пастка для ботів: людина його не бачить і не заповнює
  website: z.string().optional(),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type DeliveryInput = z.infer<typeof deliverySchema>;

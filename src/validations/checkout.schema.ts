import { z } from "zod";
import { phoneSchema } from "@/validations/phone.schema";

export const checkoutSchema = z.object({
  customerName: z.string().trim().min(2, "Введіть ім'я та прізвище"),
  phone: phoneSchema,
  deliveryAddress: z
    .string()
    .trim()
    .min(5, "Вкажіть місто та номер відділення Нової Пошти"),
  // Поле-пастка для ботів: людина його не бачить і не заповнює
  website: z.string().optional(),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

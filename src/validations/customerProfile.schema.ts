import { z } from "zod";
import { phoneSchema } from "@/validations/phone.schema";
import { deliverySelectionSchema } from "@/lib/delivery/deliverySelection";

export const customerProfileSchema = z.object({
  name: z.string().trim().min(2, "Введіть ім'я та прізвище").max(100),
  // Телефон можна залишити порожнім
  phone: z.union([z.literal(""), phoneSchema]),
  delivery: deliverySelectionSchema.nullable(),
});

export type CustomerProfileInput = z.input<typeof customerProfileSchema>;
export type CustomerProfileUpdate = z.output<typeof customerProfileSchema>;

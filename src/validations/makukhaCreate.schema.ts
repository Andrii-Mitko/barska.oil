import { z } from "zod";
import { priceSchema } from "@/validations/price.schema";

export const makukhaCreateSchema = z.object({
  name: z.string().min(1, "Вкажіть назву"),
  pricePerKg: priceSchema,
  inStock: z.boolean(),
  description: z.string().optional(),
});

export type MakukhaCreateInput = z.infer<typeof makukhaCreateSchema>;

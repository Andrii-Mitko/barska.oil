import { z } from "zod";
import { labelInfoSchema } from "@/validations/labelInfo.schema";
import { priceSchema } from "@/validations/price.schema";

export const feedUpdateSchema = z.object({
  price: priceSchema,

  inStock: z.boolean(),

  weightKg: z.coerce.number().positive("Вага повинна бути більшою за 0"),

  formula: z.string().min(1, "Вкажіть рецептуру"),

  description: z.string().optional(),

  label: labelInfoSchema.optional(),

  images: z.array(z.string()).default([]),
});

export type FeedUpdateInput = z.infer<typeof feedUpdateSchema>;

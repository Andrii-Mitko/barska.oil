import { z } from "zod";
import { labelInfoSchema } from "@/validations/labelInfo.schema";
import { priceSchema } from "@/validations/price.schema";

export const productUpdateSchema = z.object({
  price: priceSchema,
  inStock: z.boolean(),
  unitsPerBox: z.coerce.number().int().positive().optional(),
  description: z.string().optional(),
  label: labelInfoSchema.optional(),
  images: z
    .array(z.string())
    .optional()
    .transform((images) =>
      (images ?? []).filter((url) => url.trim().length > 0),
    ),
});

export type ProductUpdateInput = z.infer<typeof productUpdateSchema>;

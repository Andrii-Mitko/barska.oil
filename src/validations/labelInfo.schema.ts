import { z } from "zod";
import { LABEL_VALUE_MAX } from "@/lib/label/labelFields";

const labelValueSchema = z
  .string()
  .trim()
  .max(LABEL_VALUE_MAX, `Не більше ${LABEL_VALUE_MAX} символів`)
  .optional();

export const labelInfoSchema = z
  .object({
    composition: labelValueSchema,
    netWeight: labelValueSchema,
    nutrition: labelValueSchema,
    shelfLife: labelValueSchema,
    storage: labelValueSchema,
    manufacturer: labelValueSchema,
    standard: labelValueSchema,
  })
  // Очищене поле має зникнути з бази, а не лишитися порожнім рядком
  .transform((label) =>
    Object.fromEntries(Object.entries(label).filter(([, value]) => value)),
  );

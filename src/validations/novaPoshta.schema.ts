import { z } from "zod";
import { MAX_ESTIMATED_KG } from "@/lib/delivery/deliveryPrice";

const NP_REF_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// НП шукає тільки кирилицею: латиницю відсікаємо одразу
const SEARCH_TEXT_REGEX = /^[\u0400-\u04FF0-9\s'’ʼ.,()№-]*$/;
const LATIN_HINT = "Введіть назву українською";

// У довіднику НП апостроф звичайний: Кам'янець
const normalizeApostrophes = (value: string) => value.replace(/[’ʼ]/g, "'");

export function npRefSchema(message: string) {
  return z.string().regex(NP_REF_REGEX, message);
}

export const warehouseKindSchema = z.enum(["branch", "postomat"]);

export const settlementQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .min(2, "Введіть щонайменше 2 літери")
    .max(50)
    .regex(SEARCH_TEXT_REGEX, LATIN_HINT)
    .transform(normalizeApostrophes),
});

export const warehouseQuerySchema = z.object({
  cityRef: npRefSchema("Некоректний населений пункт"),
  kind: warehouseKindSchema,
  q: z
    .string()
    .trim()
    .max(50)
    .regex(SEARCH_TEXT_REGEX, LATIN_HINT)
    .transform(normalizeApostrophes),
});

export const deliveryPriceQuerySchema = z.object({
  cityRef: npRefSchema("Некоректний населений пункт"),
  kind: warehouseKindSchema,
  weight: z.coerce.number().int().min(1).max(MAX_ESTIMATED_KG),
  // Сотнями, щоб однакові запити бралися з кешу
  sum: z.coerce.number().int().min(100).max(1_000_000).multipleOf(100),
});

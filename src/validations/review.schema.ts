import { z } from "zod";
import {
  REVIEW_NAME_MAX,
  REVIEW_STATUSES,
  REVIEW_TEXT_MAX,
} from "@/lib/reviews/reviewRules";

export const reviewFormSchema = z.object({
  rating: z
    .number("Поставте оцінку")
    .int()
    .min(1, "Поставте оцінку")
    .max(5, "Поставте оцінку"),
  authorName: z
    .string()
    .trim()
    .min(2, "Вкажіть ім'я")
    .max(REVIEW_NAME_MAX, `Ім'я — до ${REVIEW_NAME_MAX} символів`),
  text: z
    .string()
    .trim()
    .max(REVIEW_TEXT_MAX, `Відгук — до ${REVIEW_TEXT_MAX} символів`)
    .optional(),
});

export const reviewCreateSchema = reviewFormSchema.extend({
  token: z.string().max(100),
});

export const reviewStatusSchema = z.object({
  status: z.enum(REVIEW_STATUSES, "Невідома дія"),
});

export type ReviewFormInput = z.infer<typeof reviewFormSchema>;

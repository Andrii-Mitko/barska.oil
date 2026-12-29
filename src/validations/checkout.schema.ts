import { z } from "zod";
import {
  DELIVERY_METHODS,
  PAYMENT_METHODS,
  isPaymentAllowed,
} from "@/lib/shop/payment";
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

const PAYMENT_REQUIRED = "Оберіть спосіб оплати";

export const checkoutFieldsSchema = z.object({
  customerName: z.string().trim().min(2, "Введіть ім'я та прізвище"),
  phone: phoneSchema,
  deliveryMethod: z.enum(DELIVERY_METHODS),
  // Відділення Нової Пошти. Для самовивозу поля немає
  delivery: deliverySchema.optional(),
  paymentMethod: z.enum(PAYMENT_METHODS, PAYMENT_REQUIRED),
  customerComment: z
    .string()
    .trim()
    .max(CUSTOMER_COMMENT_MAX, `Коментар — до ${CUSTOMER_COMMENT_MAX} символів`)
    .optional(),
  // Поле-пастка для ботів: людина його не бачить і не заповнює
  website: z.string().optional(),
});

type CheckoutChoice = Pick<
  z.infer<typeof checkoutFieldsSchema>,
  "deliveryMethod" | "delivery" | "paymentMethod"
>;

/** Відділення потрібне лише для НП, а оплата має підходити до доставки */
export function checkDeliveryAndPayment(
  { deliveryMethod, delivery, paymentMethod }: CheckoutChoice,
  context: z.RefinementCtx,
): void {
  if (deliveryMethod === "nova_poshta" && !delivery) {
    context.addIssue({
      code: "custom",
      path: ["delivery"],
      message: "Оберіть відділення або поштомат зі списку",
    });
  }

  if (!isPaymentAllowed(deliveryMethod, paymentMethod)) {
    context.addIssue({
      code: "custom",
      path: ["paymentMethod"],
      message: PAYMENT_REQUIRED,
    });
  }
}

export const checkoutSchema = checkoutFieldsSchema.superRefine(
  checkDeliveryAndPayment,
);

export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type DeliveryInput = z.infer<typeof deliverySchema>;

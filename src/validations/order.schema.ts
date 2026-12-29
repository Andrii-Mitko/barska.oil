import { z } from "zod";
import {
  checkDeliveryAndPayment,
  checkoutFieldsSchema,
} from "@/validations/checkout.schema";

// Захист від абсурдних замовлень (і випадкових, і навмисних)
const MAX_QUANTITY = 1000;
const MAX_ITEMS = 50;

// Від клієнта беремо ТІЛЬКИ що і скільки.
// Назву, ціну, одиницю та вагу сервер бере з бази.
// Зайві поля (pricePerUnit тощо) zod просто відкидає.
const orderItemSchema = z.object({
  productSlug: z.string().trim().min(1).max(200),
  quantity: z.coerce.number().int().min(1).max(MAX_QUANTITY),
});

// Ті самі поля, що й у формі кошика (ім'я, телефон, адреса, пастка) + товари
export const orderSchema = checkoutFieldsSchema
  .extend({
    // Кошик могли відкрити ще до появи вибору: тоді діють колишні умови
    deliveryMethod:
      checkoutFieldsSchema.shape.deliveryMethod.default("nova_poshta"),
    paymentMethod:
      checkoutFieldsSchema.shape.paymentMethod.default("bank_transfer"),
    items: z
      .array(orderItemSchema)
      .min(1, "Кошик порожній")
      .max(MAX_ITEMS, "Забагато позицій у кошику"),
  })
  .superRefine(checkDeliveryAndPayment);

export type OrderInput = z.infer<typeof orderSchema>;
export type OrderItemRequest = z.infer<typeof orderItemSchema>;

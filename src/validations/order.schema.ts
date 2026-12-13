import { z } from "zod";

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

export const orderSchema = z.object({
  customerName: z.string().min(2, "Введіть ім'я та прізвище"),
  phone: z.string().min(10, "Введіть коректний номер телефону"),
  deliveryAddress: z
    .string()
    .min(5, "Вкажіть місто та номер відділення Нової Пошти"),
  items: z
    .array(orderItemSchema)
    .min(1, "Кошик порожній")
    .max(MAX_ITEMS, "Забагато позицій у кошику"),
});

export type OrderInput = z.infer<typeof orderSchema>;
export type OrderItemRequest = z.infer<typeof orderItemSchema>;

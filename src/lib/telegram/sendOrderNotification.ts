import { formatPayment } from "@/lib/shop/payment";
import { sendAdminMessage } from "@/lib/telegram/sendAdminMessage";
import type { PaymentMethod } from "@/types/order";

interface OrderNotificationItem {
  productSlug: string;
  productName: string;
  quantity: number;
  pricePerUnit: number;
  unit?: "шт" | "кг";
  weightKg?: number;
}

export interface OrderNotificationInput {
  orderNumber: number;
  customerName: string;
  phone: string;
  deliveryAddress: string;
  paymentMethod?: PaymentMethod;
  prepaymentFrom?: number;
  customerComment?: string;
  items: OrderNotificationItem[];
  totalSum: number;
}

// true — Telegram прийняв повідомлення
export async function sendOrderNotification(
  input: OrderNotificationInput,
  { delayed = false }: { delayed?: boolean } = {},
): Promise<boolean> {
  const itemsList = input.items
    .map((item) => {
      const unit = item.unit ?? "шт";

      const weight =
        unit === "шт" && item.weightKg ? ` (${item.weightKg} кг)` : "";

      return `${item.productName} — ${item.quantity} ${unit}${weight} × ${item.pricePerUnit} грн`;
    })
    .join("\n");

  const payment = formatPayment(input);

  const text = [
    `🛒 Нове замовлення №${input.orderNumber}`,
    ...(delayed ? ["⏳ Надсилаємо із запізненням: Telegram був недоступний"] : []),
    `👤 ${input.customerName}`,
    `📞 ${input.phone}`,
    `📦 ${input.deliveryAddress}`,
    ...(payment ? [`💳 ${payment}`] : []),
    ...(input.customerComment ? [`💬 ${input.customerComment}`] : []),
    "——",
    itemsList,
    "——",
    `Всього: ${input.totalSum} грн`,
  ].join("\n");

  return sendAdminMessage(text);
}

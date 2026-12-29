import { formatPayment } from "@/lib/shop/payment";
import type { PaymentMethod } from "@/types/order";

const TELEGRAM_TIMEOUT_MS = 8000;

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
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    console.error("TELEGRAM_BOT_TOKEN або TELEGRAM_CHAT_ID не задані");
    return false;
  }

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

  const url = `https://api.telegram.org/bot${token}/sendMessage`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text }),
      signal: AbortSignal.timeout(TELEGRAM_TIMEOUT_MS),
    });

    if (!response.ok) {
      console.error(
        "Telegram не прийняв повідомлення:",
        response.status,
        await response.text(),
      );
      return false;
    }

    return true;
  } catch (error) {
    console.error("Помилка відправки в Telegram:", error);
    return false;
  }
}

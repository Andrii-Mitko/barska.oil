const TELEGRAM_TIMEOUT_MS = 8000;

interface OrderNotificationItem {
  productSlug: string;
  productName: string;
  quantity: number;
  pricePerUnit: number;
  unit?: "шт" | "кг";
  weightKg?: number;
}

interface OrderNotificationInput {
  orderNumber: number;
  customerName: string;
  phone: string;
  deliveryAddress: string;
  customerComment?: string;
  items: OrderNotificationItem[];
  totalSum: number;
}

export async function sendOrderNotification(
  input: OrderNotificationInput,
): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    console.error("TELEGRAM_BOT_TOKEN або TELEGRAM_CHAT_ID не задані");
    return;
  }

  const itemsList = input.items
    .map((item) => {
      const unit = item.unit ?? "шт";

      const weight =
        unit === "шт" && item.weightKg ? ` (${item.weightKg} кг)` : "";

      return `${item.productName} — ${item.quantity} ${unit}${weight} × ${item.pricePerUnit} грн`;
    })
    .join("\n");

  const text = [
    `🛒 Нове замовлення №${input.orderNumber}`,
    `👤 ${input.customerName}`,
    `📞 ${input.phone}`,
    `📦 ${input.deliveryAddress}`,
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
    }
  } catch (error) {
    console.error("Помилка відправки в Telegram:", error);
  }
}

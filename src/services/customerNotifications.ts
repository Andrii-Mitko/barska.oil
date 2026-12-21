import { Order } from "@/models/Order";
import { callTelegram } from "@/lib/telegram/customerBot";
import { SITE_NAME } from "@/lib/seo/config";
import { SHOP_PHONE_DISPLAY } from "@/lib/shop/contacts";
import type { CustomerNotificationType, IOrder } from "@/types/order";

export type NotifiableOrder = Pick<
  IOrder,
  | "_id"
  | "orderNumber"
  | "totalSum"
  | "ttn"
  | "delivery"
  | "deliveryAddress"
  | "telegramChatId"
>;

export const NOTIFIABLE_FIELDS =
  "orderNumber totalSum ttn delivery deliveryAddress telegramChatId";

// Ці повідомлення надсилаємо один раз. ТТН — щоразу, коли її змінили.
const ONCE_ONLY: CustomerNotificationType[] = [
  "confirmed",
  "shipped",
  "arrived",
  "delivered",
  "cancelled",
];

function trackingLine(ttn: string): string {
  return `ТТН: ${ttn}\nВідстежити: https://novaposhta.ua/tracking/${ttn}`;
}

export function buildNotificationText(
  order: NotifiableOrder,
  type: CustomerNotificationType,
): string {
  const number = order.orderNumber ? `№${order.orderNumber}` : "";
  const place = order.delivery?.warehouseName ?? order.deliveryAddress;

  switch (type) {
    case "confirmed":
      return `✅ Замовлення ${number} підтверджено.\nСума: ${order.totalSum} ₴. Готуємо до відправлення.`;
    case "shipped":
      return order.ttn
        ? `📦 Замовлення ${number} відправлено Новою Поштою.\n${trackingLine(order.ttn)}`
        : `📦 Замовлення ${number} відправлено Новою Поштою. Номер ТТН надішлемо окремо.`;
    case "ttn":
      return `📦 Номер ТТН для замовлення ${number}:\n${trackingLine(order.ttn ?? "")}`;
    case "arrived":
      return `📍 Замовлення ${number} прибуло у відділення:\n${place}\nЗаберіть, будь ласка, найближчими днями.`;
    case "delivered":
      return `🎉 Замовлення ${number} отримано. Дякуємо, що обрали «${SITE_NAME}»! Будемо раді бачити вас знову.`;
    case "cancelled":
      return `Замовлення ${number} скасовано. Якщо це помилка, зателефонуйте нам: ${SHOP_PHONE_DISPLAY}.`;
  }
}

/**
 * Пише покупцю в Telegram, якщо він підписався. Спершу резервує запис
 * у notifications, тож два одночасні запуски не надішлють повідомлення двічі.
 * Помилки не ламають збереження замовлення.
 */
export async function notifyCustomer(
  order: NotifiableOrder,
  type: CustomerNotificationType,
): Promise<void> {
  if (!order.telegramChatId) return;
  if (type === "ttn" && !order.ttn) return;

  const entry = { type, sentAt: new Date() };

  try {
    if (ONCE_ONLY.includes(type)) {
      const reserved = await Order.updateOne(
        { _id: order._id, "notifications.type": { $ne: type } },
        { $push: { notifications: entry } },
      );

      if (reserved.modifiedCount === 0) return;
    } else {
      await Order.updateOne(
        { _id: order._id },
        { $push: { notifications: entry } },
      );
    }

    const result = await callTelegram("sendMessage", {
      chat_id: order.telegramChatId,
      text: buildNotificationText(order, type),
      link_preview_options: { is_disabled: true },
    });

    if (result.ok) return;

    console.error(
      `Telegram ${type} для замовлення ${order.orderNumber}:`,
      result.status,
      result.description,
    );

    // Не вийшло — прибираємо запис, щоб спробувати наступного разу
    await Order.updateOne(
      { _id: order._id },
      {
        $pull: { notifications: { type, sentAt: entry.sentAt } },
        // 403 — покупець заблокував бота: більше не пишемо
        ...(result.status === 403 ? { $unset: { telegramChatId: 1 } } : {}),
      },
    );
  } catch (error) {
    console.error(`Telegram ${type} для замовлення ${order.orderNumber}:`, error);
  }
}

export function welcomeText(order: NotifiableOrder): string {
  const lines = [
    `Готово! Тепер тут будуть сповіщення про замовлення №${order.orderNumber} у «${SITE_NAME}»: підтвердження, відправлення з номером ТТН і прибуття у відділення.`,
  ];

  if (order.ttn) {
    lines.push(`\nЗамовлення вже відправлено.\n${trackingLine(order.ttn)}`);
  }

  return lines.join("\n");
}

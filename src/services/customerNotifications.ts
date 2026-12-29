import { Order } from "@/models/Order";
import { callTelegram } from "@/lib/telegram/customerBot";
import { sendEmail, isEmailConfigured } from "@/lib/email/sendEmail";
import { buildEmail } from "@/lib/email/emailLayout";
import { getReviewUrl } from "@/lib/reviews/reviewToken";
import { SITE_NAME, SITE_URL } from "@/lib/seo/config";
import { SHOP_PHONE_DISPLAY } from "@/lib/shop/contacts";
import { formatPayment, getNextStepText } from "@/lib/shop/payment";
import { PICKUP_POINT } from "@/lib/shop/pickup";
import type {
  CustomerNotificationType,
  IOrder,
  NotificationChannel,
} from "@/types/order";

export type NotifiableOrder = Pick<
  IOrder,
  | "_id"
  | "orderNumber"
  | "totalSum"
  | "ttn"
  | "deliveryMethod"
  | "delivery"
  | "deliveryAddress"
  | "paymentMethod"
  | "prepaymentFrom"
  | "telegramChatId"
  | "customerEmail"
>;

export const NOTIFIABLE_FIELDS =
  "orderNumber totalSum ttn deliveryMethod delivery deliveryAddress paymentMethod prepaymentFrom telegramChatId customerEmail";

// Ці повідомлення надсилаємо один раз. ТТН — щоразу, коли її змінили.
const ONCE_ONLY: CustomerNotificationType[] = [
  "received",
  "confirmed",
  "shipped",
  "arrived",
  "delivered",
  "cancelled",
];

// «Прийнято» в Telegram не шлемо: покупець підписується вже після замовлення
const TELEGRAM_TYPES: CustomerNotificationType[] = [
  ...ONCE_ONLY.filter((type) => type !== "received"),
  "ttn",
];

function trackingLine(ttn: string): string {
  return `ТТН: ${ttn}\nВідстежити: https://novaposhta.ua/tracking/${ttn}`;
}

function deliveredText(order: NotifiableOrder, number: string): string {
  const thanks = `🎉 Замовлення ${number} отримано. Дякуємо, що обрали «${SITE_NAME}»! Будемо раді бачити вас знову.`;
  const reviewUrl = getReviewUrl(String(order._id));

  return reviewUrl
    ? `${thanks}\n\nЯк вам покупка? Залиште відгук, це займе хвилину: ${reviewUrl}`
    : thanks;
}

function receivedText(order: NotifiableOrder, number: string): string {
  const payment = formatPayment(order);

  return [
    `🛒 Замовлення ${number} прийнято.`,
    `Сума: ${order.totalSum} ₴.`,
    order.deliveryMethod === "pickup"
      ? order.deliveryAddress
      : `Доставка: ${order.deliveryAddress}`,
    ...(payment ? [`Оплата: ${payment}`] : []),
    getNextStepText(order),
  ].join("\n");
}

export function buildNotificationText(
  order: NotifiableOrder,
  type: CustomerNotificationType,
): string {
  const number = order.orderNumber ? `№${order.orderNumber}` : "";
  const place = order.delivery?.warehouseName ?? order.deliveryAddress;
  const isPickup = order.deliveryMethod === "pickup";

  switch (type) {
    case "received":
      return receivedText(order, number);
    case "confirmed":
      return `✅ Замовлення ${number} підтверджено.\nСума: ${order.totalSum} ₴. Готуємо до ${isPickup ? "видачі" : "відправлення"}.`;
    case "shipped":
      if (isPickup) {
        return `📦 Замовлення ${number} готове, можна забирати.\n${PICKUP_POINT.address}\n${PICKUP_POINT.hours}`;
      }

      return order.ttn
        ? `📦 Замовлення ${number} відправлено Новою Поштою.\n${trackingLine(order.ttn)}`
        : `📦 Замовлення ${number} відправлено Новою Поштою. Номер ТТН надішлемо окремо.`;
    case "ttn":
      return `📦 Номер ТТН для замовлення ${number}:\n${trackingLine(order.ttn ?? "")}`;
    case "arrived":
      return `📍 Замовлення ${number} прибуло у відділення:\n${place}\nЗаберіть, будь ласка, найближчими днями.`;
    case "delivered":
      return deliveredText(order, number);
    case "cancelled":
      return `Замовлення ${number} скасовано. Якщо це помилка, зателефонуйте нам: ${SHOP_PHONE_DISPLAY}.`;
  }
}

const EMAIL_SUBJECTS: Record<CustomerNotificationType, string> = {
  received: "прийнято",
  confirmed: "підтверджено",
  shipped: "відправлено",
  ttn: "номер ТТН",
  arrived: "прибуло у відділення",
  delivered: "отримано",
  cancelled: "скасовано",
};

function getEmailSubject(
  order: NotifiableOrder,
  type: CustomerNotificationType,
): string {
  return type === "shipped" && order.deliveryMethod === "pickup"
    ? "можна забирати"
    : EMAIL_SUBJECTS[type];
}

// Записи без каналу — з часів, коли були лише повідомлення в Telegram
function channelFilter(channel: NotificationChannel) {
  return channel === "telegram" ? { $in: ["telegram", null] } : "email";
}

/** true — можна надсилати: запис зарезервовано, і ніхто інший його не надішле */
async function reserve(
  order: NotifiableOrder,
  type: CustomerNotificationType,
  channel: NotificationChannel,
  sentAt: Date,
): Promise<boolean> {
  const entry = { type, channel, sentAt };

  if (!ONCE_ONLY.includes(type)) {
    await Order.updateOne(
      { _id: order._id },
      { $push: { notifications: entry } },
    );
    return true;
  }

  const reserved = await Order.updateOne(
    {
      _id: order._id,
      notifications: {
        $not: { $elemMatch: { type, channel: channelFilter(channel) } },
      },
    },
    { $push: { notifications: entry } },
  );

  return reserved.modifiedCount === 1;
}

async function release(
  order: NotifiableOrder,
  type: CustomerNotificationType,
  channel: NotificationChannel,
  sentAt: Date,
  unsubscribeTelegram = false,
): Promise<void> {
  await Order.updateOne(
    { _id: order._id },
    {
      $pull: { notifications: { type, channel, sentAt } },
      ...(unsubscribeTelegram ? { $unset: { telegramChatId: 1 } } : {}),
    },
  );
}

async function notifyTelegram(
  order: NotifiableOrder,
  type: CustomerNotificationType,
): Promise<void> {
  if (!order.telegramChatId || !TELEGRAM_TYPES.includes(type)) return;

  const sentAt = new Date();
  if (!(await reserve(order, type, "telegram", sentAt))) return;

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

  // Не вийшло — прибираємо запис, щоб спробувати наступного разу.
  // 403 — покупець заблокував бота: більше не пишемо.
  await release(order, type, "telegram", sentAt, result.status === 403);
}

async function notifyEmail(
  order: NotifiableOrder,
  type: CustomerNotificationType,
): Promise<void> {
  if (!order.customerEmail || !isEmailConfigured()) return;

  const sentAt = new Date();
  if (!(await reserve(order, type, "email", sentAt))) return;

  const number = order.orderNumber ? `№${order.orderNumber}` : "";
  const subject = `Замовлення ${number} — ${getEmailSubject(order, type)}`;
  const { html, text } = buildEmail(subject, [
    buildNotificationText(order, type),
    `Усі ваші замовлення: ${SITE_URL}/account/orders`,
  ]);

  try {
    await sendEmail({ to: order.customerEmail, subject, html, text });
  } catch (error) {
    console.error(`Email ${type} для замовлення ${order.orderNumber}:`, error);
    await release(order, type, "email", sentAt);
  }
}

/**
 * Повідомляє покупця всіма доступними каналами: Telegram, якщо підписався,
 * і лист, якщо замовлення з кабінету з підтвердженою поштою.
 * Помилки не ламають збереження замовлення.
 */
export async function notifyCustomer(
  order: NotifiableOrder,
  type: CustomerNotificationType,
): Promise<void> {
  if (type === "ttn" && !order.ttn) return;

  const results = await Promise.allSettled([
    notifyTelegram(order, type),
    notifyEmail(order, type),
  ]);

  for (const result of results) {
    if (result.status === "rejected") {
      console.error(
        `Сповіщення ${type} для замовлення ${order.orderNumber}:`,
        result.reason,
      );
    }
  }
}

export function welcomeText(order: NotifiableOrder): string {
  const steps =
    order.deliveryMethod === "pickup"
      ? "підтвердження і коли його можна забрати"
      : "підтвердження, відправлення з номером ТТН і прибуття у відділення";

  const lines = [
    `Готово! Тепер тут будуть сповіщення про замовлення №${order.orderNumber} у «${SITE_NAME}»: ${steps}.`,
  ];

  if (order.ttn) {
    lines.push(`\nЗамовлення вже відправлено.\n${trackingLine(order.ttn)}`);
  }

  return lines.join("\n");
}

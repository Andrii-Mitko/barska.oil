import type { Types } from "mongoose";
import { Order } from "@/models/Order";
import {
  sendOrderNotification,
  type OrderNotificationInput,
} from "@/lib/telegram/sendOrderNotification";

// Перша спроба йде одразу після замовлення, тому свіжі не чіпаємо
const RETRY_AFTER_MS = 2 * 60 * 1000;
const RETRY_FOR_MS = 3 * 24 * 60 * 60 * 1000;
const MAX_PER_RUN = 20;

const NOTICE_FIELDS =
  "orderNumber customerName phone deliveryAddress paymentMethod prepaymentFrom customerComment items totalSum";

type AdminOrderNotice = OrderNotificationInput & {
  _id: Types.ObjectId | string;
};

export interface AdminNotificationsRunResult {
  pending: number;
  sent: number;
}

export async function notifyAdminAboutOrder(
  { _id, ...input }: AdminOrderNotice,
  { delayed = false }: { delayed?: boolean } = {},
): Promise<boolean> {
  const sent = await sendOrderNotification(input, { delayed });

  if (sent) {
    try {
      await Order.updateOne(
        { _id: String(_id) },
        { $unset: { adminNotifyPending: 1 } },
      );
    } catch (error) {
      console.error("Не вдалося зняти позначку Telegram:", error);
    }
  }

  return sent;
}

// Досилаємо власнику замовлення, про які Telegram не дізнався
export async function retryAdminNotifications(): Promise<AdminNotificationsRunResult> {
  const now = Date.now();

  const orders = await Order.find({
    adminNotifyPending: true,
    createdAt: {
      $gte: new Date(now - RETRY_FOR_MS),
      $lte: new Date(now - RETRY_AFTER_MS),
    },
  })
    .select(NOTICE_FIELDS)
    .sort({ createdAt: 1 })
    .limit(MAX_PER_RUN)
    .lean<AdminOrderNotice[]>();

  let sent = 0;

  for (const order of orders) {
    const ok = await notifyAdminAboutOrder(order, { delayed: true });

    // Telegram знову не відповідає — решту спробуємо наступного разу
    if (!ok) break;

    sent += 1;
  }

  return { pending: orders.length, sent };
}

import type { AnyBulkWriteOperation, QueryFilter } from "mongoose";
import { Order } from "@/models/Order";
import { getTrackingStatuses } from "@/services/novaPoshta";
import {
  isArrivedCode,
  orderStatusFromTracking,
} from "@/lib/orders/trackingStatus";
import {
  NOTIFIABLE_FIELDS,
  notifyCustomer,
  type NotifiableOrder,
} from "@/services/customerNotifications";
import type { IOrder } from "@/types/order";

const RECHECK_AFTER_MS = 15 * 60 * 1000;
const TRACK_FOR_DAYS = 60;
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_ORDERS_PER_RUN = 500;

export interface TrackingRunResult {
  checked: number;
  changed: number;
}

type TrackableOrder = NotifiableOrder &
  Pick<IOrder, "phone" | "status" | "tracking">;

const TRACKABLE_FIELDS = `phone status tracking ${NOTIFIABLE_FIELDS}`;

async function applyTracking(
  orders: TrackableOrder[],
): Promise<TrackingRunResult> {
  const withTtn = orders.filter(
    (order): order is TrackableOrder & { ttn: string } => Boolean(order.ttn),
  );

  if (withTtn.length === 0) return { checked: 0, changed: 0 };

  const statuses = await getTrackingStatuses(
    withTtn.map((order) => ({ ttn: order.ttn, phone: order.phone })),
  );
  const statusByTtn = new Map(statuses.map((status) => [status.ttn, status]));

  const now = new Date();
  const operations: AnyBulkWriteOperation<IOrder>[] = [];
  const arrivedOrders: TrackableOrder[] = [];
  const deliveredOrders: TrackableOrder[] = [];
  let changed = 0;

  for (const order of withTtn) {
    const tracking = statusByTtn.get(order.ttn);
    if (!tracking) continue;

    const trackingChanged =
      order.tracking?.statusCode !== tracking.statusCode ||
      order.tracking?.status !== tracking.status;

    const nextStatus = orderStatusFromTracking(tracking.statusCode);
    const statusChanged = nextStatus !== null && nextStatus !== order.status;

    const set: Record<string, unknown> = {
      "tracking.statusCode": tracking.statusCode,
      "tracking.status": tracking.status,
      "tracking.scheduledDeliveryDate": tracking.scheduledDeliveryDate,
      "tracking.checkedAt": now,
    };
    const push: Record<string, unknown> = {};

    if (trackingChanged && isArrivedCode(tracking.statusCode)) {
      arrivedOrders.push(order);
    }

    if (trackingChanged) {
      set["tracking.changedAt"] = now;
      push.trackingHistory = {
        statusCode: tracking.statusCode,
        status: tracking.status,
        at: now,
      };
    }

    if (statusChanged) {
      set.status = nextStatus;
      push.statusHistory = { status: nextStatus, changedAt: now };
      if (nextStatus === "delivered") deliveredOrders.push(order);
    }

    if (trackingChanged || statusChanged) changed += 1;

    operations.push({
      updateOne: {
        // ttn у фільтрі: якщо його щойно змінили, старий статус не запишемо
        filter: { _id: order._id, ttn: order.ttn },
        update: {
          $set: set,
          ...(Object.keys(push).length > 0 ? { $push: push } : {}),
        },
      },
    });
  }

  if (operations.length > 0) {
    await Order.bulkWrite(operations);
  }

  for (const order of arrivedOrders) {
    await notifyCustomer(order, "arrived");
  }

  for (const order of deliveredOrders) {
    await notifyCustomer(order, "delivered");
  }

  return { checked: withTtn.length, changed };
}

/**
 * Питає НП про всі відправлені замовлення з ТТН.
 * Без force пропускає ті, що перевіряли менше 15 хвилин тому.
 */
export async function refreshTracking({
  force,
}: {
  force: boolean;
}): Promise<TrackingRunResult> {
  const filter: QueryFilter<IOrder> = {
    status: "shipped",
    ttn: { $exists: true, $ne: "" },
    createdAt: { $gte: new Date(Date.now() - TRACK_FOR_DAYS * DAY_MS) },
  };

  if (!force) {
    filter.$or = [
      { "tracking.checkedAt": { $exists: false } },
      { "tracking.checkedAt": { $lt: new Date(Date.now() - RECHECK_AFTER_MS) } },
    ];
  }

  const orders = await Order.find(filter)
    .select(TRACKABLE_FIELDS)
    .sort({ createdAt: -1 })
    .limit(MAX_ORDERS_PER_RUN)
    .lean();

  return applyTracking(orders as unknown as TrackableOrder[]);
}

// Покупець відкрив «Мої замовлення»: оновлюємо тільки його посилки
export async function refreshCustomerTracking(
  userId: string,
): Promise<TrackingRunResult> {
  const orders = await Order.find({
    userId,
    status: "shipped",
    ttn: { $exists: true, $ne: "" },
    createdAt: { $gte: new Date(Date.now() - TRACK_FOR_DAYS * DAY_MS) },
    $or: [
      { "tracking.checkedAt": { $exists: false } },
      { "tracking.checkedAt": { $lt: new Date(Date.now() - RECHECK_AFTER_MS) } },
    ],
  })
    .select(TRACKABLE_FIELDS)
    .sort({ createdAt: -1 })
    .limit(MAX_ORDERS_PER_RUN)
    .lean();

  return applyTracking(orders as unknown as TrackableOrder[]);
}

// Одразу після збереження ТТН: видно, чи НП знає такий номер
export async function refreshOrderTracking(id: string): Promise<void> {
  const order = await Order.findById(id).select(TRACKABLE_FIELDS).lean();
  if (!order?.ttn) return;

  await applyTracking([order as unknown as TrackableOrder]);
}

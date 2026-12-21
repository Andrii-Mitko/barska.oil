import type { QueryFilter, UpdateQuery } from "mongoose";
import { Order } from "@/models/Order";
import { ORDER_STATUSES } from "@/lib/orders/orderStatus";
import type { IOrder, OrderStatus } from "@/types/order";
import type { OrderUpdate } from "@/validations/adminOrder.schema";
import {
  notifyCustomer,
  type NotifiableOrder,
} from "@/services/customerNotifications";

const MAX_ORDERS = 100;

export type OrderStatusCounts = Record<OrderStatus | "all", number>;

interface AdminOrdersFilter {
  status: OrderStatus | null;
  query: string;
}

interface AdminOrdersResult {
  orders: IOrder[];
  counts: OrderStatusCounts;
  hasMore: boolean;
}

let legacyStatusesMigrated = false;

// Колишній статус «Оброблена» тепер «Підтверджене».
// Можна прибрати, коли в базі не залишиться старих заявок зі статусом processed.
async function migrateLegacyStatuses(): Promise<void> {
  if (legacyStatusesMigrated) return;

  await Order.collection.updateMany(
    { status: "processed" },
    { $set: { status: "confirmed" } },
  );

  legacyStatusesMigrated = true;
}

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Шукаємо за ім'ям, номером замовлення, телефоном або ТТН
function buildSearchFilter(query: string): QueryFilter<IOrder>[] | null {
  const text = query.trim();
  if (!text) return null;

  const conditions: QueryFilter<IOrder>[] = [
    { customerName: { $regex: escapeRegex(text), $options: "i" } },
  ];

  if (text.includes("@")) {
    conditions.push({
      customerEmail: { $regex: escapeRegex(text), $options: "i" },
    });
  }

  const digits = text.replace(/\D/g, "");

  if (digits.length >= 3) {
    // 0671234567 і +380671234567 — це один номер
    const phoneDigits = digits.replace(/^(38)?0/, "");

    conditions.push(
      { phone: { $regex: escapeRegex(phoneDigits) } },
      { ttn: { $regex: escapeRegex(digits) } },
    );

    if (digits.length <= 7) {
      conditions.push({ orderNumber: Number(digits) });
    }
  }

  return conditions;
}

export async function getAdminOrders({
  status,
  query,
}: AdminOrdersFilter): Promise<AdminOrdersResult> {
  await migrateLegacyStatuses();

  const filter: QueryFilter<IOrder> = {};
  if (status) filter.status = status;

  const search = buildSearchFilter(query);
  if (search) filter.$or = search;

  const [orders, groups] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .limit(MAX_ORDERS + 1)
      .lean(),
    Order.aggregate<{ _id: OrderStatus; count: number }>([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
  ]);

  const counts = Object.fromEntries(
    ["all", ...ORDER_STATUSES].map((key) => [key, 0]),
  ) as OrderStatusCounts;

  for (const group of groups) {
    if (group._id in counts) counts[group._id] = group.count;
    counts.all += group.count;
  }

  return {
    orders: (orders as unknown as IOrder[]).slice(0, MAX_ORDERS),
    counts,
    hasMore: orders.length > MAX_ORDERS,
  };
}

/**
 * Оновлює статус, ТТН і коментар. Кожна зміна статусу йде в історію.
 * Якщо вписали ТТН у нове чи підтверджене замовлення — воно стає «Відправлене».
 */
export async function updateOrder(
  id: string,
  changes: OrderUpdate,
): Promise<IOrder | null> {
  await migrateLegacyStatuses();

  const current = await Order.findById(id).select("status ttn").lean();
  if (!current) return null;

  let nextStatus = changes.status;

  if (
    !nextStatus &&
    changes.ttn &&
    (current.status === "new" || current.status === "confirmed")
  ) {
    nextStatus = "shipped";
  }

  const set: Partial<Pick<IOrder, "status" | "ttn" | "managerComment">> = {};
  const unset: Partial<
    Record<"ttn" | "managerComment" | "tracking" | "trackingHistory", 1>
  > = {};

  if (changes.ttn !== undefined) {
    if (changes.ttn) set.ttn = changes.ttn;
    else unset.ttn = 1;

    // Інша ТТН — інша посилка: старий трекінг більше не про неї
    if (changes.ttn !== (current.ttn ?? "")) {
      unset.tracking = 1;
      unset.trackingHistory = 1;
    }
  }

  if (changes.managerComment !== undefined) {
    if (changes.managerComment) set.managerComment = changes.managerComment;
    else unset.managerComment = 1;
  }

  const statusChanged = nextStatus !== undefined && nextStatus !== current.status;

  const update: UpdateQuery<IOrder> = {};

  if (statusChanged) {
    set.status = nextStatus;
    update.$push = {
      statusHistory: { status: nextStatus, changedAt: new Date() },
    };
  }

  if (Object.keys(set).length > 0) update.$set = set;
  if (Object.keys(unset).length > 0) update.$unset = unset;

  const updated = (await Order.findByIdAndUpdate(id, update, {
    returnDocument: "after",
    runValidators: true,
  }).lean()) as unknown as IOrder | null;

  if (updated) {
    await notifyAboutChanges(updated, {
      newStatus: statusChanged ? nextStatus : undefined,
      ttnChanged: Boolean(changes.ttn) && changes.ttn !== (current.ttn ?? ""),
    });
  }

  return updated;
}

async function notifyAboutChanges(
  order: NotifiableOrder & Pick<IOrder, "status">,
  { newStatus, ttnChanged }: { newStatus?: OrderStatus; ttnChanged: boolean },
): Promise<void> {
  if (
    newStatus === "confirmed" ||
    newStatus === "shipped" ||
    newStatus === "delivered" ||
    newStatus === "cancelled"
  ) {
    await notifyCustomer(order, newStatus);
    return;
  }

  // ТТН додали чи виправили вже після відправлення
  if (ttnChanged && order.status === "shipped") {
    await notifyCustomer(order, "ttn");
  }
}

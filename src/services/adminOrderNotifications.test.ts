import { afterEach, describe, expect, it, vi } from "vitest";
import {
  notifyAdminAboutOrder,
  retryAdminNotifications,
} from "@/services/adminOrderNotifications";

const order = vi.hoisted(() => ({ find: vi.fn(), updateOne: vi.fn() }));
const telegram = vi.hoisted(() => ({ sendOrderNotification: vi.fn() }));

vi.mock("@/models/Order", () => ({ Order: order }));
vi.mock("@/lib/telegram/sendOrderNotification", () => telegram);

interface FindQuery<T> {
  select: () => FindQuery<T>;
  sort: () => FindQuery<T>;
  limit: () => FindQuery<T>;
  lean: () => Promise<T>;
}

function findQuery<T>(value: T): FindQuery<T> {
  const query: FindQuery<T> = {
    select: () => query,
    sort: () => query,
    limit: () => query,
    lean: () => Promise.resolve(value),
  };
  return query;
}

const ORDER_ID = "6560f1c2a1b2c3d4e5f60789";

const notice = {
  orderNumber: 1001,
  customerName: "Іван Петренко",
  phone: "+380677407135",
  deliveryAddress: "Бар, відділення №1",
  items: [
    { productSlug: "oliya-5l", productName: "Олія 5 л", quantity: 1, pricePerUnit: 350 },
  ],
  totalSum: 350,
};

describe("notifyAdminAboutOrder", () => {
  it("після успішної відправки знімає позначку", async () => {
    telegram.sendOrderNotification.mockResolvedValue(true);

    expect(await notifyAdminAboutOrder({ _id: ORDER_ID, ...notice })).toBe(true);
    expect(telegram.sendOrderNotification).toHaveBeenCalledWith(notice, { delayed: false });
    expect(order.updateOne).toHaveBeenCalledWith(
      { _id: ORDER_ID },
      { $unset: { adminNotifyPending: 1 } },
    );
  });

  it("якщо Telegram не прийняв, позначка лишається", async () => {
    telegram.sendOrderNotification.mockResolvedValue(false);

    expect(await notifyAdminAboutOrder({ _id: ORDER_ID, ...notice })).toBe(false);
    expect(order.updateOne).not.toHaveBeenCalled();
  });

  it("помилка бази після відправки не ламає сповіщення", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    telegram.sendOrderNotification.mockResolvedValue(true);
    order.updateOne.mockRejectedValue(new Error("db down"));

    expect(await notifyAdminAboutOrder({ _id: ORDER_ID, ...notice })).toBe(true);
  });
});

describe("retryAdminNotifications", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("досилає всі пропущені замовлення з позначкою «із запізненням»", async () => {
    const pending = [1001, 1002, 1003].map((orderNumber, index) => ({
      _id: `${ORDER_ID.slice(0, -1)}${index}`,
      ...notice,
      orderNumber,
    }));
    order.find.mockReturnValue(findQuery(pending));
    order.updateOne.mockResolvedValue(undefined);
    telegram.sendOrderNotification.mockResolvedValue(true);

    expect(await retryAdminNotifications()).toEqual({ pending: 3, sent: 3 });
    expect(telegram.sendOrderNotification).toHaveBeenCalledTimes(3);
    expect(telegram.sendOrderNotification).toHaveBeenLastCalledWith(
      expect.objectContaining({ orderNumber: 1003 }),
      { delayed: true },
    );
  });

  it("шукає лише позначені замовлення віком від 2 хвилин до 3 днів", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-25T10:00:00Z"));
    order.find.mockReturnValue(findQuery([]));

    await retryAdminNotifications();

    expect(order.find).toHaveBeenCalledWith({
      adminNotifyPending: true,
      createdAt: {
        $gte: new Date("2026-12-22T10:00:00Z"),
        $lte: new Date("2026-12-25T09:58:00Z"),
      },
    });
  });

  it("зупиняється після першої невдачі, щоб не чекати даремно", async () => {
    order.find.mockReturnValue(
      findQuery([
        { _id: ORDER_ID, ...notice },
        { _id: ORDER_ID, ...notice, orderNumber: 1002 },
      ]),
    );
    telegram.sendOrderNotification.mockResolvedValue(false);

    expect(await retryAdminNotifications()).toEqual({ pending: 2, sent: 0 });
    expect(telegram.sendOrderNotification).toHaveBeenCalledTimes(1);
  });
});

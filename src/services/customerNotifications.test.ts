import { describe, expect, it, vi } from "vitest";
import {
  buildNotificationText,
  welcomeText,
  type NotifiableOrder,
} from "@/services/customerNotifications";

vi.mock("@/models/Order", () => ({ Order: {} }));
vi.mock("@/lib/telegram/customerBot", () => ({ callTelegram: vi.fn() }));
vi.mock("@/lib/email/sendEmail", () => ({
  isEmailConfigured: () => false,
  sendEmail: vi.fn(),
}));

const npOrder: NotifiableOrder = {
  _id: "6560f1c2a1b2c3d4e5f60789",
  orderNumber: 1001,
  totalSum: 350,
  deliveryMethod: "nova_poshta",
  deliveryAddress: "Нова Пошта: Бар — Відділення №1",
  paymentMethod: "cash_on_delivery",
};

const pickupOrder: NotifiableOrder = {
  _id: "6560f1c2a1b2c3d4e5f60789",
  orderNumber: 1002,
  totalSum: 350,
  deliveryMethod: "pickup",
  deliveryAddress: "Самовивіз: м. Бар, вул. Бони Сфорци, 8",
  paymentMethod: "cash_on_pickup",
};

describe("buildNotificationText", () => {
  it("у листі «прийнято» є спосіб оплати", () => {
    const text = buildNotificationText(npOrder, "received");

    expect(text).toContain("Доставка: Нова Пошта: Бар — Відділення №1");
    expect(text).toContain("Оплата: Післяплата");
    expect(text).not.toContain("реквізити");
  });

  it("старе замовлення без способу оплати — текст, як раніше", () => {
    const text = buildNotificationText(
      { ...npOrder, deliveryMethod: undefined, paymentMethod: undefined },
      "received",
    );

    expect(text).toBe(
      "🛒 Замовлення №1001 прийнято.\nСума: 350 ₴.\nДоставка: Нова Пошта: Бар — Відділення №1\nМи зателефонуємо, щоб підтвердити замовлення, і повідомимо реквізити для оплати.",
    );
  });

  it("самовивіз не «відправляємо Новою Поштою»", () => {
    const messages = (["received", "confirmed", "shipped"] as const).map(
      (type) => buildNotificationText(pickupOrder, type),
    );

    for (const text of messages) {
      expect(text).not.toMatch(/Нов\S+ Пошт|ТТН|відправлен/);
    }

    expect(messages[2]).toContain("можна забирати");
    expect(messages[2]).toContain("вул. Бони Сфорци, 8");
    expect(messages[2]).toContain("08:00–17:00");
  });

  it("для Нової Пошти шле ТТН", () => {
    const text = buildNotificationText(
      { ...npOrder, ttn: "20450000000000" },
      "shipped",
    );

    expect(text).toContain("відправлено Новою Поштою");
    expect(text).toContain("20450000000000");
  });
});

describe("отримане замовлення", () => {
  it("запрошує залишити відгук за особистим посиланням", () => {
    vi.stubEnv("BETTER_AUTH_SECRET", "test-secret");

    expect(buildNotificationText(npOrder, "delivered")).toMatch(
      /Залиште відгук.*\/review\/6560f1c2a1b2c3d4e5f60789-[\w-]{22}$/,
    );
  });

  it("без секрету — просто подяка, як раніше", () => {
    vi.stubEnv("BETTER_AUTH_SECRET", "");

    expect(buildNotificationText(npOrder, "delivered")).toBe(
      "🎉 Замовлення №1001 отримано. Дякуємо, що обрали «Барська Олія»! Будемо раді бачити вас знову.",
    );
  });
});

describe("welcomeText", () => {
  it("обіцяє ТТН лише для Нової Пошти", () => {
    expect(welcomeText(npOrder)).toContain("ТТН");
    expect(welcomeText(pickupOrder)).not.toContain("ТТН");
  });
});

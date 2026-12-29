import { beforeEach, describe, expect, it, vi } from "vitest";
import { sendOrderNotification } from "@/lib/telegram/sendOrderNotification";

const input = {
  orderNumber: 1001,
  customerName: "Іван Петренко",
  phone: "+380677407135",
  deliveryAddress: "Бар, відділення №1",
  customerComment: "Подзвоніть перед відправкою",
  items: [
    { productSlug: "oliya-5l", productName: "Олія 5 л", quantity: 2, pricePerUnit: 350 },
    { productSlug: "makukha", productName: "Макуха", quantity: 3, pricePerUnit: 12, unit: "кг" as const },
  ],
  totalSum: 736,
};

function sentText(fetchMock: ReturnType<typeof vi.fn>): string {
  const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  return (JSON.parse(String(init.body)) as { text: string }).text;
}

describe("sendOrderNotification", () => {
  beforeEach(() => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "test-token");
    vi.stubEnv("TELEGRAM_CHAT_ID", "123");
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("надсилає замовлення з товарами, коментарем і сумою", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    expect(await sendOrderNotification(input)).toBe(true);

    const text = sentText(fetchMock);
    expect(text).toContain("Нове замовлення №1001");
    expect(text).toContain("Олія 5 л — 2 шт × 350 грн");
    expect(text).toContain("Макуха — 3 кг × 12 грн");
    expect(text).toContain("💬 Подзвоніть перед відправкою");
    expect(text).toContain("Всього: 736 грн");
    expect(text).not.toContain("запізненням");
  });

  it("показує спосіб оплати й передоплату", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await sendOrderNotification({
      ...input,
      paymentMethod: "cash_on_delivery",
      prepaymentFrom: 200,
    });

    expect(sentText(fetchMock)).toContain("💳 Післяплата, передоплата від 200 ₴");
  });

  it("старе замовлення без способу оплати — без рядка про оплату", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await sendOrderNotification(input);

    expect(sentText(fetchMock)).not.toContain("💳");
  });

  it("обмежує запит до Telegram за часом", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await sendOrderNotification(input);

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("позначає повторну відправку", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await sendOrderNotification(input, { delayed: true });

    expect(sentText(fetchMock)).toContain("запізненням");
  });

  it("повертає false, якщо Telegram відмовив або не відповів", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("down", { status: 502 })));
    expect(await sendOrderNotification(input)).toBe(false);

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new DOMException("timeout", "TimeoutError")));
    expect(await sendOrderNotification(input)).toBe(false);
  });

  it("без налаштувань бота нічого не надсилає", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    expect(await sendOrderNotification(input)).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

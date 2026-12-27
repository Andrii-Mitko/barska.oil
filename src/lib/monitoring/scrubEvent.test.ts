import type { ErrorEvent } from "@sentry/nextjs";
import { describe, expect, it } from "vitest";
import { scrubEvent } from "@/lib/monitoring/scrubEvent";

function errorEvent(value: string): ErrorEvent {
  return { type: undefined, exception: { values: [{ type: "Error", value }] } };
}

function scrubMessage(value: string): string | undefined {
  return scrubEvent(errorEvent(value)).exception?.values?.[0].value;
}

describe("scrubEvent", () => {
  it.each(["+380677407135", "0677407135", "067 740 71 35", "(067) 740-71-35", "380677407135"])(
    "ховає телефон %s",
    (phone) => {
      expect(scrubMessage(`Замовлення для ${phone} не збережено`)).toBe(
        "Замовлення для [phone] не збережено",
      );
    },
  );

  it("ховає пошту", () => {
    expect(scrubMessage("dup key: ivan.petrenko@gmail.com")).toBe("dup key: [email]");
  });

  it("ховає токен бота і пароль від бази", () => {
    const text = scrubMessage(
      "https://api.telegram.org/bot123456789:AAbbCCddEEffGGhhIIjjKKllMM/sendMessage mongodb+srv://shop:pa55word@cluster0.mongodb.net/barska",
    );

    expect(text).toBe(
      "https://api.telegram.org/bot[token]/sendMessage mongodb+srv://[credentials]@cluster0.mongodb.net/barska",
    );
  });

  it("не чіпає номер замовлення, суму і дату", () => {
    const text = "Замовлення №1042 на 1050 грн, 2026-12-27T09:48:28.576Z";

    expect(scrubMessage(text)).toBe(text);
  });

  it("залишає службові ідентифікатори події без змін", () => {
    const event: ErrorEvent = {
      ...errorEvent("x"),
      event_id: "0677407135abcdef0677407135abcdef",
    };

    expect(scrubEvent(event).event_id).toBe(event.event_id);
  });

  it("з аргументів console.error лишає текст, а об'єкти з даними відкидає", () => {
    const event: ErrorEvent = {
      ...errorEvent("Validation failed"),
      extra: {
        arguments: ["Order save failed:", { value: "Іван Петренко" }, 500],
      },
    };

    expect(scrubEvent(event).extra).toEqual({
      arguments: ["Order save failed:", 500],
    });
  });
});

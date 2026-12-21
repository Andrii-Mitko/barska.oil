import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongodb";
import { safeEqual } from "@/lib/auth/safeEqual";
import { SITE_NAME, SITE_URL } from "@/lib/seo/config";
import { SHOP_PHONE_DISPLAY } from "@/lib/shop/contacts";
import { Order } from "@/models/Order";
import {
  NOTIFIABLE_FIELDS,
  welcomeText,
  type NotifiableOrder,
} from "@/services/customerNotifications";

interface TelegramUpdate {
  message?: {
    chat: { id: number; type: string };
    text?: string;
  };
}

const START_TOKEN_REGEX = /^\/start(?:\s+([A-Za-z0-9_-]{8,64}))?$/;

// Відповідаємо прямо у відповіді на webhook — Telegram сам надішле повідомлення
function reply(chatId: number, text: string) {
  return NextResponse.json({
    method: "sendMessage",
    chat_id: chatId,
    text,
    link_preview_options: { is_disabled: true },
  });
}

async function linkOrder(chatId: number, token: string): Promise<string> {
  await connectToDatabase();

  const order = await Order.findOneAndUpdate(
    { telegramToken: token },
    { $set: { telegramChatId: chatId } },
    { returnDocument: "after" },
  )
    .select(NOTIFIABLE_FIELDS)
    .lean();

  if (!order) {
    return "Не знайшли таке замовлення. Відкрийте посилання зі сторінки замовлення ще раз.";
  }

  return welcomeText(order as unknown as NotifiableOrder);
}

export async function POST(request: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const header = request.headers.get("x-telegram-bot-api-secret-token") ?? "";

  if (!secret || !safeEqual(header, secret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const update = (await request.json().catch(() => null)) as TelegramUpdate | null;
  const message = update?.message;

  // Нам цікаві лише особисті повідомлення боту
  if (!message || message.chat.type !== "private") {
    return NextResponse.json({ ok: true });
  }

  const chatId = message.chat.id;
  const match = START_TOKEN_REGEX.exec((message.text ?? "").trim());

  try {
    if (match?.[1]) {
      return reply(chatId, await linkOrder(chatId, match[1]));
    }

    if (match) {
      return reply(
        chatId,
        `Вітаємо! Я надсилаю сповіщення про замовлення в «${SITE_NAME}».\nЩоб їх отримувати, після оформлення замовлення на ${SITE_URL} натисніть «Стежити за замовленням у Telegram».`,
      );
    }

    return reply(
      chatId,
      `Я лише надсилаю сповіщення і не читаю повідомлення 🙂\nПитання щодо замовлення — за телефоном ${SHOP_PHONE_DISPLAY}.`,
    );
  } catch (error) {
    console.error("Telegram webhook error:", error);
    // 200, щоб Telegram не повторював те саме оновлення без кінця
    return NextResponse.json({ ok: true });
  }
}

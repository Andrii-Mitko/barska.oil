import { NextResponse } from "next/server";
import { SITE_URL } from "@/lib/seo/config";
import { callTelegram, getCustomerBot } from "@/lib/telegram/customerBot";

// Відкрити один раз у браузері, увійшовши в адмінку:
// підключає бота для покупців до сайту
export async function GET() {
  const bot = getCustomerBot();
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;

  if (!bot || !secret) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Додайте TELEGRAM_CUSTOMER_BOT_TOKEN, TELEGRAM_CUSTOMER_BOT_USERNAME і TELEGRAM_WEBHOOK_SECRET у Vercel та зробіть Redeploy",
      },
      { status: 500 },
    );
  }

  const webhookUrl = `${SITE_URL}/api/telegram/webhook`;

  const [me, webhook] = await Promise.all([
    callTelegram<{ username: string }>("getMe", {}),
    callTelegram("setWebhook", {
      url: webhookUrl,
      secret_token: secret,
      allowed_updates: ["message"],
      drop_pending_updates: true,
    }),
  ]);

  if (!me.ok || !webhook.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: me.description ?? webhook.description ?? "Telegram не відповів",
      },
      { status: 502 },
    );
  }

  return NextResponse.json({
    ok: true,
    bot: `@${me.result?.username}`,
    webhook: webhookUrl,
  });
}

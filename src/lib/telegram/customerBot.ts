import "server-only";

const API_TIMEOUT_MS = 8000;

interface CustomerBot {
  token: string;
  username: string;
}

// Бот для покупців. Без змінних оточення сповіщення просто вимкнені.
export function getCustomerBot(): CustomerBot | null {
  const token = process.env.TELEGRAM_CUSTOMER_BOT_TOKEN;
  const username = process.env.TELEGRAM_CUSTOMER_BOT_USERNAME?.replace(/^@/, "");

  return token && username ? { token, username } : null;
}

export function getTelegramStartUrl(startToken: string): string | null {
  const bot = getCustomerBot();
  return bot ? `https://t.me/${bot.username}?start=${startToken}` : null;
}

export async function callTelegram<T>(
  method: string,
  payload: Record<string, unknown>,
): Promise<{ ok: boolean; status: number; result?: T; description?: string }> {
  const bot = getCustomerBot();

  if (!bot) {
    return { ok: false, status: 0, description: "Бот для покупців не налаштований" };
  }

  const response = await fetch(
    `https://api.telegram.org/bot${bot.token}/${method}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    },
  );

  const data = (await response.json().catch(() => null)) as {
    ok?: boolean;
    result?: T;
    description?: string;
  } | null;

  return {
    ok: response.ok && data?.ok === true,
    status: response.status,
    result: data?.result,
    description: data?.description,
  };
}

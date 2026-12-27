import { SENTRY_DSN } from "@/lib/monitoring/dsn";

const MAX_REPORTS_PER_PAGE = 5;

let reports = 0;

function isOwnClientError(error: unknown): error is Error {
  if (!(error instanceof Error)) return false;

  // digest мають лише помилки із сервера, а їх уже зафіксував onRequestError
  if ("digest" in error && error.digest) return false;

  // Решта — розширення браузера та сторонні скрипти
  return Boolean(error.stack?.includes("/_next/static/"));
}

// SDK Sentry важить близько 80 КБ, тому вантажимо його, лише коли помилка вже сталася
export async function reportClientError(error: unknown): Promise<void> {
  if (!SENTRY_DSN || !isOwnClientError(error)) return;
  if (reports >= MAX_REPORTS_PER_PAGE) return;

  reports += 1;

  try {
    const { captureException } = await import("@/lib/monitoring/sentryClient");
    captureException(error);
  } catch {
    // Немає інтернету або блокувальник реклами: сайт має працювати й без Sentry
  }
}

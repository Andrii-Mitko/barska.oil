interface SecurityHeadersOptions {
  isDev: boolean;
  sentryDsn: string | undefined;
}

interface Header {
  key: string;
  value: string;
}

// Браузер блокує все, чого немає у списку нижче. Підключаєш новий сервіс
// (карту, чат, віджет) — додай сюди його адресу. Щоб лише перевірити список,
// нічого не блокуючи, тимчасово заміни на "Content-Security-Policy-Report-Only".
export const CSP_HEADER = "Content-Security-Policy";

const GOOGLE_TAG = "https://www.googletagmanager.com";
const GOOGLE_ANALYTICS = "https://*.google-analytics.com";
const CLOUDINARY = "https://res.cloudinary.com";

function getSentryOrigin(dsn: string | undefined): string[] {
  return dsn && URL.canParse(dsn) ? [new URL(dsn).origin] : [];
}

/** Звідки сторінкам дозволено брати скрипти, картинки та куди надсилати дані */
export function getContentSecurityPolicy({
  isDev,
  sentryDsn,
}: SecurityHeadersOptions): string {
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    // 'unsafe-inline': Next.js вбудовує свої скрипти в HTML. Без нього кожну
    // сторінку довелося б збирати на сервері при кожному відкритті.
    // 'unsafe-eval' потрібен React лише для npm run dev.
    "script-src": [
      "'self'",
      "'unsafe-inline'",
      ...(isDev ? ["'unsafe-eval'", "https://va.vercel-scripts.com"] : []),
      GOOGLE_TAG,
    ],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", CLOUDINARY, GOOGLE_TAG, GOOGLE_ANALYTICS],
    "font-src": ["'self'"],
    "connect-src": [
      "'self'",
      GOOGLE_TAG,
      GOOGLE_ANALYTICS,
      "https://*.google.com",
      ...getSentryOrigin(sentryDsn),
    ],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };

  return Object.entries(directives)
    .map(([name, sources]) => `${name} ${sources.join(" ")}`)
    .join("; ");
}

export function getSecurityHeaders(options: SecurityHeadersOptions): Header[] {
  return [
    { key: CSP_HEADER, value: getContentSecurityPolicy(options) },
    // Не вгадувати тип файлу: текст не запуститься як скрипт
    { key: "X-Content-Type-Options", value: "nosniff" },
    // Іншим сайтам видно лише домен, без адреси сторінки
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    // Наш сайт не можна вбудувати в чужу сторінку
    { key: "X-Frame-Options", value: "DENY" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=()",
    },
  ];
}

import type { ErrorEvent } from "@sentry/nextjs";

const PATTERNS: [RegExp, string][] = [
  // Токен бота стоїть прямо в адресі запиту до Telegram
  [/bot\d{6,}:[\w-]{20,}/g, "bot[token]"],
  [/(mongodb(?:\+srv)?:\/\/)[^@\s"']+@/g, "$1[credentials]@"],
  [/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "[email]"],
  [
    /(?<![\da-f])(?:\+?38[\s-]?)?\(?0\d{2}\)?[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}(?![\da-f])/gi,
    "[phone]",
  ],
];

const SCRUBBED_FIELDS = [
  "message",
  "logentry",
  "exception",
  "extra",
  "request",
  "breadcrumbs",
  "contexts",
  "tags",
  "transaction",
] as const;

const MAX_DEPTH = 12;

function scrubValue(value: unknown, depth = 0): unknown {
  if (typeof value === "string") {
    return PATTERNS.reduce(
      (text, [pattern, replacement]) => text.replace(pattern, replacement),
      value,
    );
  }

  if (value === null || typeof value !== "object") return value;
  if (depth >= MAX_DEPTH) return "[...]";

  if (Array.isArray(value)) {
    return value.map((item) => scrubValue(item, depth + 1));
  }

  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, scrubValue(item, depth + 1)]),
  );
}

// Поруч з текстом console.error лежить і об'єкт помилки, а в ньому — дані покупця.
// Сама помилка вже є в exception, тому залишаємо тільки текст.
function keepTextArguments(extra: ErrorEvent["extra"]): ErrorEvent["extra"] {
  if (!Array.isArray(extra?.arguments)) return extra;

  return {
    ...extra,
    arguments: extra.arguments.filter((argument) => typeof argument !== "object"),
  };
}

// Прибирає телефони, пошту й секрети з того, що йде в Sentry
export function scrubEvent(source: ErrorEvent): ErrorEvent {
  const event = { ...source, extra: keepTextArguments(source.extra) };

  const scrubbed = SCRUBBED_FIELDS.filter((field) => event[field] !== undefined).map(
    (field) => [field, scrubValue(event[field])],
  );

  return { ...event, ...Object.fromEntries(scrubbed) };
}

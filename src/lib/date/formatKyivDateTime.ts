// Сервер Vercel працює в UTC, тому час показуємо явно за Києвом
const fullFormatter = new Intl.DateTimeFormat("uk-UA", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Kyiv",
});

const shortFormatter = new Intl.DateTimeFormat("uk-UA", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Kyiv",
});

export function formatKyivDateTime(
  date: Date | string,
  format: "full" | "short" = "full",
): string {
  const formatter = format === "full" ? fullFormatter : shortFormatter;
  return formatter.format(new Date(date));
}

const dayFormatter = new Intl.DateTimeFormat("uk-UA", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Europe/Kyiv",
});

/** «28 грудня 2026 р.» */
export function formatKyivDay(date: Date | string): string {
  return dayFormatter.format(new Date(date));
}

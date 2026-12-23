// Сторінка входу, після якої адмінка повертає туди, де закінчилась сесія
export function getAdminLoginUrl(): string {
  const next = `${window.location.pathname}${window.location.search}`;
  return `/admin/login?expired=1&next=${encodeURIComponent(next)}`;
}

// Після входу пускаємо лише на сторінки адмінки, не на чужі сайти
export function getSafeAdminNext(value: string | null): string {
  if (!value || !/^\/admin(\/|\?|$)/.test(value)) return "/admin";
  if (value.startsWith("/admin/login")) return "/admin";
  return value;
}

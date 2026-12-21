const DEFAULT_NEXT_PATH = "/account";

/**
 * Куди повернути покупця після входу.
 * Лише шлях усередині сайту: "//evil.com" чи "https://..." не пропускаємо.
 */
export function getSafeNextPath(value: unknown): string {
  if (typeof value !== "string") return DEFAULT_NEXT_PATH;
  if (!value.startsWith("/") || value.startsWith("//")) return DEFAULT_NEXT_PATH;
  if (value.includes("\\") || /[\u0000-\u001f]/.test(value)) {
    return DEFAULT_NEXT_PATH;
  }
  if (value.startsWith("/api/") || value.startsWith("/account/login")) {
    return DEFAULT_NEXT_PATH;
  }

  return value;
}

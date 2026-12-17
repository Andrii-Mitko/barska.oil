import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Порівнює рядки за однаковий час, хоч вони збігаються, хоч ні.
 * Звичайне === зупиняється на першій різниці, і за часом відповіді
 * теоретично можна вгадувати пароль по символу.
 * Хешуємо обидва рядки, щоб довжина теж нічого не видавала.
 */
export function safeEqual(a: string, b: string): boolean {
  const hashA = createHash("sha256").update(a).digest();
  const hashB = createHash("sha256").update(b).digest();

  return timingSafeEqual(hashA, hashB);
}

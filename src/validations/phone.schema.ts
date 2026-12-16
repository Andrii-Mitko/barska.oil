import { z } from "zod";

const UA_PHONE_REGEX = /^\+380\d{9}$/;

/**
 * Приводить український номер до формату +380XXXXXXXXX.
 * Приймає: "067 740 71 35", "(067) 740-71-35", "380677407135", "+380677407135".
 * Якщо номер не схожий на український — повертає як є, і далі його відсіє regex.
 */
export function normalizeUaPhone(value: string): string {
  const digits = value.replace(/\D/g, "");

  // 0677407135 → 380677407135
  if (digits.length === 10 && digits.startsWith("0")) {
    return `+38${digits}`;
  }

  // 80677407135 → 380677407135
  if (digits.length === 11 && digits.startsWith("80")) {
    return `+3${digits}`;
  }

  if (digits.length === 12 && digits.startsWith("380")) {
    return `+${digits}`;
  }

  return value.trim();
}

export const phoneSchema = z
  .string()
  .trim()
  .min(1, "Введіть номер телефону")
  .transform(normalizeUaPhone)
  .pipe(
    z
      .string()
      .regex(UA_PHONE_REGEX, "Введіть номер у форматі +380 XX XXX XX XX"),
  );

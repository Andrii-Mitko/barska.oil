import { createHmac } from "node:crypto";
import { safeEqual } from "@/lib/auth/safeEqual";
import { SITE_URL } from "@/lib/seo/config";

const SIGNATURE_LENGTH = 22;
const TOKEN_REGEX = /^([a-f0-9]{24})-([A-Za-z0-9_-]{22})$/;

function sign(orderId: string): string | null {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) return null;

  return createHmac("sha256", secret)
    .update(`review:${orderId}`)
    .digest("base64url")
    .slice(0, SIGNATURE_LENGTH);
}

/**
 * Особисте посилання на відгук. Підпис рахуємо з номера замовлення,
 * тому воно працює і для старих замовлень, а вгадати чуже не можна.
 */
export function getReviewUrl(orderId: string): string | null {
  const path = getReviewPath(orderId);
  return path && `${SITE_URL}${path}`;
}

export function getReviewPath(orderId: string): string | null {
  const signature = sign(orderId);
  return signature && `/review/${orderId}-${signature}`;
}

/** id замовлення, якщо підпис справжній */
export function readReviewToken(token: string): string | null {
  const [, orderId, signature] = TOKEN_REGEX.exec(token) ?? [];
  if (!orderId || !signature) return null;

  const expected = sign(orderId);
  return expected && safeEqual(signature, expected) ? orderId : null;
}

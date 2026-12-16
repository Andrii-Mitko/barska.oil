import { RateLimit } from "@/models/RateLimit";

interface RateLimitOptions {
  limit: number;
  windowMs: number;
}

/**
 * Рахує спробу для ключа (наприклад, "order:1.2.3.4").
 * Повертає true, якщо ліміт уже вичерпано — тоді запит треба відхилити.
 * Лічильник живе в MongoDB, тому працює на всіх серверах Vercel одночасно.
 */
export async function isRateLimited(
  key: string,
  { limit, windowMs }: RateLimitOptions,
): Promise<boolean> {
  const since = new Date(Date.now() - windowMs);

  const attempts = await RateLimit.countDocuments({
    key,
    createdAt: { $gte: since },
  });

  if (attempts >= limit) {
    return true;
  }

  await RateLimit.create({ key });

  return false;
}

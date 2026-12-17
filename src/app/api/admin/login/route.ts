import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongodb";
import { getClientIp } from "@/lib/http/getClientIp";
import { safeEqual } from "@/lib/auth/safeEqual";
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_TTL_SECONDS,
  createAdminSessionToken,
} from "@/lib/auth/adminSession";
import { isRateLimited } from "@/services/rateLimit";
import { adminLoginSchema } from "@/validations/adminLogin.schema";

// Не більше 5 спроб входу за 15 хвилин з однієї IP-адреси
const LOGIN_LIMIT = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

export async function POST(request: Request) {
  const adminLogin = process.env.ADMIN_LOGIN;
  const adminPassword = process.env.ADMIN_PASSWORD;
  const sessionSecret = process.env.ADMIN_SESSION_SECRET;

  if (!adminLogin || !adminPassword || !sessionSecret) {
    return NextResponse.json(
      { error: "Адмінка не налаштована на сервері" },
      { status: 500 },
    );
  }

  try {
    await connectToDatabase();

    const ip = getClientIp(request);

    const limited = await isRateLimited(`admin-login:${ip}`, {
      limit: LOGIN_LIMIT,
      windowMs: LOGIN_WINDOW_MS,
    });

    if (limited) {
      return NextResponse.json(
        { error: "Забагато спроб входу. Спробуйте через 15 хвилин." },
        { status: 429 },
      );
    }

    const body: unknown = await request.json().catch(() => null);
    const parsed = adminLoginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Невірний логін або пароль" },
        { status: 401 },
      );
    }

    // Перевіряємо обидва поля завжди, щоб час відповіді не підказував,
    // що саме неправильне — логін чи пароль
    const isLoginValid = safeEqual(parsed.data.login, adminLogin);
    const isPasswordValid = safeEqual(parsed.data.password, adminPassword);

    if (!isLoginValid || !isPasswordValid) {
      return NextResponse.json(
        { error: "Невірний логін або пароль" },
        { status: 401 },
      );
    }

    const token = await createAdminSessionToken(sessionSecret);
    const response = NextResponse.json({ success: true });

    response.cookies.set(ADMIN_SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: ADMIN_SESSION_TTL_SECONDS,
    });

    return response;
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Помилка входу" }, { status: 500 });
  }
}

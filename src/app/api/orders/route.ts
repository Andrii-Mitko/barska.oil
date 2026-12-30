import { randomBytes } from "node:crypto";
import { NextResponse, after } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db/mongodb";
import { getClientIp } from "@/lib/http/getClientIp";
import { getPrepaymentFrom } from "@/lib/shop/payment";
import { Order } from "@/models/Order";
import { orderSchema } from "@/validations/order.schema";
import { notifyAdminAboutOrder } from "@/services/adminOrderNotifications";
import { priceOrderItems, OrderPricingError } from "@/services/orderPricing";
import {
  resolveDelivery,
  DeliveryValidationError,
} from "@/services/orderDelivery";
import { getNextOrderNumber } from "@/services/orderNumber";
import { getTelegramStartUrl } from "@/lib/telegram/customerBot";
import { isRateLimited } from "@/services/rateLimit";
import { getSessionFromRequest } from "@/services/customerSession";
import { notifyCustomer } from "@/services/customerNotifications";

// Не більше 5 заявок за 10 хвилин з однієї IP-адреси
const ORDER_LIMIT = 5;
const ORDER_WINDOW_MS = 10 * 60 * 1000;

export async function POST(request: Request) {
  try {
    await connectToDatabase();

    const ip = getClientIp(request);

    const limited = await isRateLimited(`order:${ip}`, {
      limit: ORDER_LIMIT,
      windowMs: ORDER_WINDOW_MS,
    });

    if (limited) {
      return NextResponse.json(
        { error: "Забагато заявок. Спробуйте трохи пізніше." },
        { status: 429 },
      );
    }

    const body: unknown = await request.json().catch(() => null);
    const parsed = orderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Некоректні дані форми", details: z.flattenError(parsed.error) },
        { status: 400 },
      );
    }

    const { customerName, phone, deliveryMethod, paymentMethod, website } =
      parsed.data;
    const customerComment = parsed.data.customerComment || undefined;

    // Пастка спрацювала — це бот. Кажемо "успіх", але нічого не зберігаємо
    // і в Telegram не шлемо, щоб бот не здогадався і не пробував інакше.
    if (website) {
      return NextResponse.json({ success: true }, { status: 201 });
    }

    // Ціни, назви та наявність — тільки з бази
    const { items, totalSum, weightKg } = await priceOrderItems(
      parsed.data.items,
    );
    const prepaymentFrom = getPrepaymentFrom(paymentMethod, {
      totalSum,
      weightKg,
    });

    const { delivery, deliveryAddress } = await resolveDelivery(
      deliveryMethod,
      parsed.data.delivery,
    );
    const orderNumber = await getNextOrderNumber();
    // Ключ для кнопки «Стежити в Telegram»: випадковий, щоб не вгадати чужий
    const telegramToken = randomBytes(16).toString("base64url");

    // Замовлення з кабінету бачить покупець; листи — лише на підтверджену пошту
    const session = await getSessionFromRequest(request).catch(() => null);
    const userId = session?.user.id;
    const customerEmail = session?.user.emailVerified
      ? session.user.email
      : undefined;

    const order = await Order.create({
      orderNumber,
      customerName,
      phone,
      deliveryMethod,
      paymentMethod,
      prepaymentFrom,
      delivery,
      deliveryAddress,
      items,
      totalSum,
      statusHistory: [{ status: "new", changedAt: new Date() }],
      telegramToken,
      userId,
      customerEmail,
      customerComment,
      adminNotifyPending: true,
    });

    // Сповіщення шлемо вже після відповіді, щоб покупець не чекав
    after(() =>
      notifyAdminAboutOrder({
        _id: order._id,
        orderNumber,
        customerName,
        phone,
        deliveryAddress,
        paymentMethod,
        prepaymentFrom,
        customerComment,
        items,
        totalSum,
      }),
    );

    if (customerEmail) {
      after(() => notifyCustomer(order.toObject(), "received"));
    }

    return NextResponse.json(
      {
        orderNumber,
        totalSum,
        prepaymentFrom,
        telegramUrl: getTelegramStartUrl(telegramToken),
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof OrderPricingError) {
      return NextResponse.json(
        { error: error.message, unavailable: error.unavailable },
        { status: 409 },
      );
    }

    if (error instanceof DeliveryValidationError) {
      return NextResponse.json({ error: error.message }, { status: 422 });
    }

    console.error(error);
    return NextResponse.json(
      { error: "Помилка створення заявки" },
      { status: 500 },
    );
  }
}

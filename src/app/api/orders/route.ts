import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongodb";
import { getClientIp } from "@/lib/http/getClientIp";
import { Order } from "@/models/Order";
import { orderSchema } from "@/validations/order.schema";
import { sendOrderNotification } from "@/lib/telegram/sendOrderNotification";
import { priceOrderItems, OrderPricingError } from "@/services/orderPricing";
import { isRateLimited } from "@/services/rateLimit";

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

    const body: unknown = await request.json();
    const parsed = orderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Некоректні дані форми", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { customerName, phone, deliveryAddress, website } = parsed.data;

    // Пастка спрацювала — це бот. Кажемо "успіх", але нічого не зберігаємо
    // і в Telegram не шлемо, щоб бот не здогадався і не пробував інакше.
    if (website) {
      return NextResponse.json({ success: true }, { status: 201 });
    }

    // Ціни, назви та наявність — тільки з бази
    const { items, totalSum } = await priceOrderItems(parsed.data.items);

    const order = await Order.create({
      customerName,
      phone,
      deliveryAddress,
      items,
      totalSum,
    });

    await sendOrderNotification({
      customerName,
      phone,
      deliveryAddress,
      items,
      totalSum,
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    if (error instanceof OrderPricingError) {
      return NextResponse.json(
        { error: error.message, unavailable: error.unavailable },
        { status: 409 },
      );
    }

    console.error(error);
    return NextResponse.json(
      { error: "Помилка створення заявки" },
      { status: 500 },
    );
  }
}

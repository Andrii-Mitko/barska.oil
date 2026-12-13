import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongodb";
import { Order } from "@/models/Order";
import { orderSchema } from "@/validations/order.schema";
import { sendOrderNotification } from "@/lib/telegram/sendOrderNotification";
import { priceOrderItems, OrderPricingError } from "@/services/orderPricing";

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = orderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Некоректні дані форми", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { customerName, phone, deliveryAddress } = parsed.data;

    await connectToDatabase();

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

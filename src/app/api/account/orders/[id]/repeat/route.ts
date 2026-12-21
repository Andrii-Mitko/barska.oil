import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import { Order } from "@/models/Order";
import { getSessionFromRequest } from "@/services/customerSession";
import { getRepeatCartItems } from "@/services/repeatOrder";
import type { OrderItem } from "@/types/order";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSessionFromRequest(request);

  if (!session) {
    return NextResponse.json({ error: "Увійдіть у кабінет" }, { status: 401 });
  }

  const { id } = await params;

  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Замовлення не знайдено" }, { status: 404 });
  }

  try {
    await connectToDatabase();

    // Тільки власне замовлення покупця
    const order = await Order.findOne({ _id: id, userId: session.user.id })
      .select("items")
      .lean();

    if (!order) {
      return NextResponse.json(
        { error: "Замовлення не знайдено" },
        { status: 404 },
      );
    }

    return NextResponse.json(
      await getRepeatCartItems(order.items as unknown as OrderItem[]),
    );
  } catch (error) {
    console.error("Repeat order error:", error);
    return NextResponse.json(
      { error: "Не вдалося повторити замовлення" },
      { status: 500 },
    );
  }
}

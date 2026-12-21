import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { z } from "zod";

import { connectToDatabase } from "@/lib/db/mongodb";
import { updateOrder } from "@/services/adminOrders";
import { refreshOrderTracking } from "@/services/orderTracking";
import { orderUpdateSchema } from "@/validations/adminOrder.schema";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;

    if (!isValidObjectId(id)) {
      return NextResponse.json(
        { error: "Замовлення не знайдено" },
        { status: 404 },
      );
    }

    const body: unknown = await request.json().catch(() => null);
    const parsed = orderUpdateSchema.safeParse(body);

    if (!parsed.success) {
      const { formErrors, fieldErrors } = z.flattenError(parsed.error);
      const message =
        Object.values(fieldErrors).flat()[0] ??
        formErrors[0] ??
        "Некоректні дані";

      return NextResponse.json({ error: message }, { status: 400 });
    }

    await connectToDatabase();

    const order = await updateOrder(id, parsed.data);

    if (!order) {
      return NextResponse.json(
        { error: "Замовлення не знайдено" },
        { status: 404 },
      );
    }

    // Нова ТТН — одразу питаємо НП. Не вийшло — не страшно, перевіримо пізніше
    if (parsed.data.ttn) {
      await refreshOrderTracking(id).catch((error: unknown) =>
        console.error("Tracking after TTN save:", error),
      );
    }

    return NextResponse.json({
      status: order.status,
      ttn: order.ttn ?? null,
      managerComment: order.managerComment ?? null,
    });
  } catch (error) {
    console.error("Order update error:", error);

    return NextResponse.json(
      { error: "Не вдалося зберегти зміни. Спробуйте ще раз." },
      { status: 500 },
    );
  }
}

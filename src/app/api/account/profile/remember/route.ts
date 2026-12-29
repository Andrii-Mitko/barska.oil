import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionFromRequest } from "@/services/customerSession";
import { rememberCheckoutDetails } from "@/services/customerProfile";
import { deliverySelectionSchema } from "@/lib/delivery/deliverySelection";
import { phoneSchema } from "@/validations/phone.schema";

const rememberSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: phoneSchema,
  // Для самовивозу відділення немає, збережене раніше не чіпаємо
  delivery: deliverySelectionSchema.optional(),
});

// Після замовлення з кабінету: дані підставляться наступного разу
export async function POST(request: Request) {
  const session = await getSessionFromRequest(request);

  if (!session) {
    return NextResponse.json({ error: "Увійдіть у кабінет" }, { status: 401 });
  }

  const parsed = rememberSchema.safeParse(
    await request.json().catch(() => null),
  );

  if (!parsed.success) {
    return NextResponse.json({ error: "Некоректні дані" }, { status: 400 });
  }

  try {
    await rememberCheckoutDetails(session.user.id, parsed.data);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Remember checkout error:", error);
    return NextResponse.json({ error: "Не вдалося зберегти" }, { status: 500 });
  }
}

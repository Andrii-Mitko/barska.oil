import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionFromRequest } from "@/services/customerSession";
import {
  getCustomerProfile,
  saveCustomerProfile,
} from "@/services/customerProfile";
import { customerProfileSchema } from "@/validations/customerProfile.schema";

function unauthorized() {
  return NextResponse.json({ error: "Увійдіть у кабінет" }, { status: 401 });
}

export async function GET(request: Request) {
  const session = await getSessionFromRequest(request);
  if (!session) return unauthorized();

  return NextResponse.json(await getCustomerProfile(session));
}

export async function PUT(request: Request) {
  const session = await getSessionFromRequest(request);
  if (!session) return unauthorized();

  const body: unknown = await request.json().catch(() => null);
  const parsed = customerProfileSchema.safeParse(body);

  if (!parsed.success) {
    const { formErrors, fieldErrors } = z.flattenError(parsed.error);
    const message =
      Object.values(fieldErrors).flat()[0] ?? formErrors[0] ?? "Некоректні дані";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  try {
    await saveCustomerProfile(session.user.id, parsed.data);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Profile save error:", error);
    return NextResponse.json(
      { error: "Не вдалося зберегти. Спробуйте ще раз." },
      { status: 500 },
    );
  }
}

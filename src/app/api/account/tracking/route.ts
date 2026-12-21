import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongodb";
import { getSessionFromRequest } from "@/services/customerSession";
import { refreshCustomerTracking } from "@/services/orderTracking";

// Оновлює статуси посилок покупця (не частіше ніж раз на 15 хвилин)
export async function POST(request: Request) {
  const session = await getSessionFromRequest(request);

  if (!session) {
    return NextResponse.json({ error: "Увійдіть у кабінет" }, { status: 401 });
  }

  try {
    await connectToDatabase();
    const { changed } = await refreshCustomerTracking(session.user.id);
    return NextResponse.json({ changed });
  } catch (error) {
    console.error("Customer tracking error:", error);
    return NextResponse.json({ changed: 0 }, { status: 502 });
  }
}

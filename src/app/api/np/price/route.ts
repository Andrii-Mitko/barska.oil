import { NextResponse, type NextRequest } from "next/server";
import { getDeliveryPrice } from "@/services/novaPoshta";
import { deliveryPriceQuerySchema } from "@/validations/novaPoshta.schema";

const CACHE_HEADERS = {
  "Cache-Control":
    "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
};

export async function GET(request: NextRequest) {
  const parsed = deliveryPriceQuerySchema.safeParse(
    Object.fromEntries(request.nextUrl.searchParams),
  );

  if (!parsed.success) {
    return NextResponse.json({ error: "Некоректний запит" }, { status: 400 });
  }

  const { cityRef, kind, weight, sum } = parsed.data;

  try {
    const price = await getDeliveryPrice(cityRef, kind, weight, sum);
    return NextResponse.json({ price }, { headers: CACHE_HEADERS });
  } catch (error) {
    // Не console.error: кошик покаже суму з таблиці тарифів, покупець нічого не втратить
    console.warn("Nova Poshta price:", error);
    return NextResponse.json(
      { error: "Нова Пошта не порахувала доставку" },
      { status: 502 },
    );
  }
}

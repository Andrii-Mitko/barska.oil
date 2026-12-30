import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  NovaPoshtaCityNotFoundError,
  getWarehouses,
} from "@/services/novaPoshta";
import { warehouseQuerySchema } from "@/validations/novaPoshta.schema";

const CACHE_HEADERS = {
  "Cache-Control":
    "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
};

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  const parsed = warehouseQuerySchema.safeParse({
    cityRef: searchParams.get("cityRef") ?? "",
    kind: searchParams.get("kind") ?? "",
    q: searchParams.get("q") ?? "",
  });

  if (!parsed.success) {
    const { fieldErrors } = z.flattenError(parsed.error);
    const message = fieldErrors.q?.[0] ?? "Некоректний запит";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const { cityRef, kind, q } = parsed.data;

  try {
    const warehouses = await getWarehouses(cityRef, kind, q);
    return NextResponse.json({ warehouses }, { headers: CACHE_HEADERS });
  } catch (error) {
    if (error instanceof NovaPoshtaCityNotFoundError) {
      return NextResponse.json(
        { error: "Не знайшли цей населений пункт. Оберіть його ще раз." },
        { status: 404 },
      );
    }

    console.error("Nova Poshta warehouses:", error);
    return NextResponse.json(
      { error: "Нова Пошта не відповідає. Спробуйте за хвилину." },
      { status: 502 },
    );
  }
}

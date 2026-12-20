import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { searchSettlements } from "@/services/novaPoshta";
import { settlementQuerySchema } from "@/validations/novaPoshta.schema";

// Довідник змінюється рідко: браузер тримає годину, CDN Vercel — добу
const CACHE_HEADERS = {
  "Cache-Control":
    "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
};

export async function GET(request: NextRequest) {
  const parsed = settlementQuerySchema.safeParse({
    q: request.nextUrl.searchParams.get("q") ?? "",
  });

  if (!parsed.success) {
    const message = z.flattenError(parsed.error).fieldErrors.q?.[0];
    return NextResponse.json(
      { error: message ?? "Некоректний запит" },
      { status: 400 },
    );
  }

  try {
    const settlements = await searchSettlements(parsed.data.q);
    return NextResponse.json({ settlements }, { headers: CACHE_HEADERS });
  } catch (error) {
    console.error("Nova Poshta settlements:", error);
    return NextResponse.json(
      { error: "Нова Пошта не відповідає. Спробуйте за хвилину." },
      { status: 502 },
    );
  }
}

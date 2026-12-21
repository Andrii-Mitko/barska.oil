import { NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db/mongodb";
import { refreshTracking } from "@/services/orderTracking";

const bodySchema = z.object({ force: z.boolean().optional() });

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => ({}));
  const parsed = bodySchema.safeParse(body);
  const force = parsed.success ? (parsed.data.force ?? false) : false;

  try {
    await connectToDatabase();
    const result = await refreshTracking({ force });

    return NextResponse.json({
      ...result,
      checkedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Tracking refresh error:", error);

    return NextResponse.json(
      { error: "Не вдалося перевірити посилки. Спробуйте за хвилину." },
      { status: 502 },
    );
  }
}

import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getCronAuthError } from "@/lib/auth/cronAuth";
import { isNewYearSeason } from "@/lib/season";

// Двічі на рік від Vercel Cron (див. vercel.json): у ніч на 5 грудня та 7 січня.
// Скидає кеш сторінок, щоб новорічне оформлення з'явилося або зникло одразу всюди.
export async function GET(request: Request) {
  const authError = getCronAuthError(request);
  if (authError) return authError;

  revalidatePath("/", "layout");

  return NextResponse.json({ isNewYear: isNewYearSeason() });
}

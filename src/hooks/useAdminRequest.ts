import { useRouter } from "next/navigation";
import { getAdminLoginUrl } from "@/lib/admin/loginUrl";

export type AdminResult =
  | { ok: true; data: unknown }
  | { ok: false; message: string };

function readError(data: unknown): string | null {
  if (
    typeof data === "object" &&
    data !== null &&
    "error" in data &&
    typeof data.error === "string"
  ) {
    return data.error;
  }

  return null;
}

// Запит з адмінки: успіх лише за відповіді сервера 2xx, інакше — текст помилки.
// Сесія закінчилась (401) — ведемо на вхід і назад на цю сторінку.
export function useAdminRequest() {
  const router = useRouter();

  return async (url: string, init?: RequestInit): Promise<AdminResult> => {
    let response: Response;

    try {
      response = await fetch(url, init);
    } catch {
      return {
        ok: false,
        message: "Немає зв'язку із сервером. Перевірте інтернет і спробуйте ще раз.",
      };
    }

    if (response.status === 401) {
      router.replace(getAdminLoginUrl());
      return { ok: false, message: "Сесія закінчилась. Увійдіть знову." };
    }

    const data: unknown = await response.json().catch(() => null);

    if (!response.ok) {
      return {
        ok: false,
        message:
          readError(data) ??
          `Не вдалося виконати дію (помилка ${response.status}). Спробуйте ще раз.`,
      };
    }

    return { ok: true, data };
  };
}

// Адреса завантаженого фото з відповіді /api/admin/upload
export function readUploadedUrl(data: unknown): string | null {
  if (
    typeof data === "object" &&
    data !== null &&
    "url" in data &&
    typeof data.url === "string"
  ) {
    return data.url;
  }

  return null;
}

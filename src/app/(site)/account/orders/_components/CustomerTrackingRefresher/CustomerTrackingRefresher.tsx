"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

function readChanged(data: unknown): number {
  if (
    typeof data === "object" &&
    data !== null &&
    "changed" in data &&
    typeof data.changed === "number"
  ) {
    return data.changed;
  }

  return 0;
}

// Посилки в дорозі: тихо питаємо НП і оновлюємо сторінку, якщо щось змінилось
export default function CustomerTrackingRefresher() {
  const router = useRouter();

  useEffect(() => {
    const controller = new AbortController();

    fetch("/api/account/tracking", {
      method: "POST",
      signal: controller.signal,
    })
      .then((response) => response.json())
      .then((data: unknown) => {
        if (readChanged(data) > 0) router.refresh();
      })
      .catch(() => {
        // Не вийшло — покажемо дані з останньої перевірки
      });

    return () => controller.abort();
  }, [router]);

  return null;
}

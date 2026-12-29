"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAdminRequest } from "@/hooks/useAdminRequest";
import { formatKyivDateTime } from "@/lib/date/formatKyivDateTime";
import styles from "./PromSyncButton.module.css";

// Перше завантаження йде частинами. Запобіжник, щоб не крутитися без кінця
const MAX_REQUESTS = 20;

interface PromSyncButtonProps {
  checkedAt: string | null;
  error: string | null;
  isFullyLoaded: boolean;
}

function readResult(
  data: unknown,
): { added: number; isFullyLoaded: boolean } | null {
  if (typeof data !== "object" || data === null) return null;

  const { added, isFullyLoaded } = data as Record<string, unknown>;

  return typeof added === "number" && typeof isFullyLoaded === "boolean"
    ? { added, isFullyLoaded }
    : null;
}

export default function PromSyncButton({
  checkedAt,
  error,
  isFullyLoaded,
}: PromSyncButtonProps) {
  const router = useRouter();
  const request = useAdminRequest();
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);

  const handleClick = async () => {
    setIsLoading(true);
    setRequestError(null);
    setMessage("Читаємо відгуки з Prom…");

    let added = 0;

    for (let step = 0; step < MAX_REQUESTS; step += 1) {
      const response = await request("/api/admin/reviews/sync", {
        method: "POST",
      });
      const result = response.ok ? readResult(response.data) : null;

      if (!result) {
        setMessage(null);
        setRequestError(
          response.ok
            ? "Не вдалося оновити відгуки з Prom. Спробуйте пізніше."
            : response.message,
        );
        break;
      }

      added += result.added;

      if (result.isFullyLoaded) {
        setMessage(
          added > 0
            ? `Готово, нових відгуків: ${added}`
            : "Нових відгуків немає",
        );
        break;
      }

      setMessage(`Завантажено відгуків: ${added}. Не закривайте сторінку…`);
    }

    setIsLoading(false);
    router.refresh();
  };

  const savedStatus = checkedAt
    ? `Оновлено з Prom ${formatKyivDateTime(checkedAt)}${isFullyLoaded ? "" : ", завантажено ще не все"}`
    : "Відгуки з Prom ще не завантажували";

  return (
    <div className={styles.bar} role="status">
      <button
        type="button"
        className={styles.button}
        onClick={() => void handleClick()}
        disabled={isLoading}
      >
        {isLoading ? "Оновлюємо…" : "Оновити з Prom"}
      </button>

      <span className={styles.text}>{message ?? savedStatus}</span>

      {(requestError || (error && !message)) && (
        <span className={styles.error}>
          {requestError ?? `Останнє оновлення не вдалося: ${error}`}
        </span>
      )}
    </div>
  );
}

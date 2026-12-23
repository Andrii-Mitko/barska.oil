"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getAdminLoginUrl } from "@/lib/admin/loginUrl";
import styles from "./TrackingRefresher.module.css";

type RefreshState =
  | { phase: "loading" }
  | { phase: "done"; checkedAt: string; changed: number }
  | { phase: "error"; message: string };

type RefreshOutcome =
  | { kind: "ok"; checkedAt: string; changed: number }
  | { kind: "unauthorized" }
  | { kind: "error"; message: string };

function isRefreshResponse(
  data: unknown,
): data is { changed: number; checkedAt: string } {
  return (
    typeof data === "object" &&
    data !== null &&
    "changed" in data &&
    typeof data.changed === "number" &&
    "checkedAt" in data &&
    typeof data.checkedAt === "string"
  );
}

// null — запит скасували (сторінку закрили)
async function requestRefresh(
  force: boolean,
  signal?: AbortSignal,
): Promise<RefreshOutcome | null> {
  try {
    const response = await fetch("/api/admin/tracking", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ force }),
      signal,
    });

    if (response.status === 401) return { kind: "unauthorized" };

    const data: unknown = await response.json().catch(() => null);

    if (!response.ok || !isRefreshResponse(data)) {
      return {
        kind: "error",
        message: "Не вдалося перевірити посилки в Новій Пошті.",
      };
    }

    return { kind: "ok", checkedAt: data.checkedAt, changed: data.changed };
  } catch {
    if (signal?.aborted) return null;
    return { kind: "error", message: "Немає зв'язку із сервером." };
  }
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("uk-UA", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Відкрили заявки — перевіряємо відправлені посилки в НП у фоні
export default function TrackingRefresher() {
  const router = useRouter();
  const [state, setState] = useState<RefreshState>({ phase: "loading" });

  const applyOutcome = useCallback(
    (outcome: RefreshOutcome | null) => {
      if (!outcome) return;

      if (outcome.kind === "unauthorized") {
        router.replace(getAdminLoginUrl());
        return;
      }

      if (outcome.kind === "error") {
        setState({ phase: "error", message: outcome.message });
        return;
      }

      setState({
        phase: "done",
        checkedAt: outcome.checkedAt,
        changed: outcome.changed,
      });

      if (outcome.changed > 0) router.refresh();
    },
    [router],
  );

  useEffect(() => {
    const controller = new AbortController();
    requestRefresh(false, controller.signal).then(applyOutcome);
    return () => controller.abort();
  }, [applyOutcome]);

  const handleClick = () => {
    setState({ phase: "loading" });
    requestRefresh(true).then(applyOutcome);
  };

  return (
    <div className={styles.bar} role="status">
      <span className={state.phase === "error" ? styles.error : styles.text}>
        {state.phase === "loading" && "Перевіряємо посилки в Новій Пошті…"}
        {state.phase === "done" &&
          `Посилки перевірено о ${formatTime(state.checkedAt)}` +
            (state.changed > 0 ? ` · оновлено: ${state.changed}` : "")}
        {state.phase === "error" && state.message}
      </span>

      <button
        type="button"
        className={styles.button}
        onClick={handleClick}
        disabled={state.phase === "loading"}
      >
        Перевірити зараз
      </button>
    </div>
  );
}

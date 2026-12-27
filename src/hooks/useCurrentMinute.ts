import { useSyncExternalStore } from "react";
import { getCurrentMinute } from "@/lib/newYearCountdown";

function subscribe(onTick: () => void): () => void {
  // Перевіряємо щосекунди, але компонент оновиться лише з новою хвилиною
  const timer = setInterval(onTick, 1000);

  return () => clearInterval(timer);
}

/** На сервері null: сторінки статичні, і час збірки показувати не можна */
export function useCurrentMinute(): number | null {
  return useSyncExternalStore(subscribe, getCurrentMinute, () => null);
}

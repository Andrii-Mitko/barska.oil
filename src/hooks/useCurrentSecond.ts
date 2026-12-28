import { useSyncExternalStore } from "react";
import { getCurrentSecond } from "@/lib/newYearCountdown";

function subscribe(onTick: () => void): () => void {
  let timer: ReturnType<typeof setTimeout>;

  // Чекаємо рівно до наступної секунди, щоб відлік не пропускав чисел
  const scheduleTick = () => {
    timer = setTimeout(
      () => {
        onTick();
        scheduleTick();
      },
      1000 - (Date.now() % 1000),
    );
  };

  scheduleTick();

  return () => clearTimeout(timer);
}

/** На сервері null: сторінки кешуються, і час їх створення показувати не можна */
export function useCurrentSecond(): number | null {
  return useSyncExternalStore(subscribe, getCurrentSecond, () => null);
}

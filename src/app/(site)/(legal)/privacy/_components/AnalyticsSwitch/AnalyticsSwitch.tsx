"use client";

import { useState, useSyncExternalStore } from "react";
import {
  isAnalyticsOff,
  setAnalyticsOff,
  subscribeToAnalyticsChoice,
} from "@/lib/analytics/analyticsChoice";
import styles from "./AnalyticsSwitch.module.css";

export default function AnalyticsSwitch() {
  const isOff = useSyncExternalStore(
    subscribeToAnalyticsChoice,
    isAnalyticsOff,
    () => false,
  );
  const [hasFailed, setHasFailed] = useState(false);

  return (
    <div className={styles.box}>
      <p role="status">
        {isOff
          ? "Google Analytics вимкнено в цьому браузері."
          : "Google Analytics увімкнено."}
      </p>
      <button
        type="button"
        className={styles.button}
        onClick={() => setHasFailed(!setAnalyticsOff(!isOff))}
      >
        {isOff ? "Увімкнути статистику" : "Вимкнути статистику"}
      </button>
      {hasFailed && (
        <p>
          Браузер не дозволив зберегти вибір. Перевірте налаштування
          приватності.
        </p>
      )}
    </div>
  );
}

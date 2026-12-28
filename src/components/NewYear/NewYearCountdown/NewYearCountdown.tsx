"use client";

import { useCurrentSecond } from "@/hooks/useCurrentSecond";
import {
  formatCountdown,
  getCountdownParts,
  getNewYearCountdown,
} from "@/lib/newYearCountdown";
import styles from "./NewYearCountdown.module.css";

// Тримає місце, доки браузер не порахує час, щоб сторінка не стрибала
const PLACEHOLDER = { year: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };

export default function NewYearCountdown() {
  const second = useCurrentSecond();
  const isReady = second !== null;
  const countdown = isReady ? getNewYearCountdown(second) : PLACEHOLDER;

  if (!countdown) return null;

  return (
    <div
      className={isReady ? styles.countdown : styles.countdownPending}
      role="timer"
      aria-label={
        isReady
          ? `До Нового року залишилось ${formatCountdown(countdown)}`
          : undefined
      }
      aria-hidden={!isReady}
    >
      <p className={styles.label}>
        {isReady ? `До Нового ${countdown.year} року` : "До Нового року"}
      </p>

      <div className={styles.cells} aria-hidden="true">
        {getCountdownParts(countdown).map(({ value, unit }, index) => (
          <div key={index} className={styles.cell}>
            <span className={styles.value}>
              {String(value).padStart(2, "0")}
            </span>
            <span className={styles.unit}>{unit}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

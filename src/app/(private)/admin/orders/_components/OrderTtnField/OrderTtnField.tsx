"use client";

import { useId, useState, type FormEvent } from "react";
import { useOrderUpdate } from "@/hooks/useOrderUpdate";
import type { OrderStatus } from "@/types/order";
import styles from "./OrderTtnField.module.css";

const TTN_REGEX = /^\d{14}$/;

interface OrderTtnFieldProps {
  orderId: string;
  ttn: string | null;
  status: OrderStatus;
}

export default function OrderTtnField({
  orderId,
  ttn,
  status,
}: OrderTtnFieldProps) {
  const inputId = useId();
  const { update, isSaving, error } = useOrderUpdate(orderId);
  const [savedTtn, setSavedTtn] = useState(ttn);
  const [isEditing, setIsEditing] = useState(!ttn);
  const [value, setValue] = useState(ttn ?? "");
  const [inputError, setInputError] = useState<string | null>(null);

  const willBecomeShipped =
    !savedTtn && (status === "new" || status === "confirmed");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const digits = value.replace(/\s/g, "");

    if (digits !== "" && !TTN_REGEX.test(digits)) {
      setInputError("ТТН Нової Пошти — це 14 цифр");
      return;
    }

    setInputError(null);

    if (digits === (savedTtn ?? "")) {
      if (savedTtn) setIsEditing(false);
      return;
    }

    const saved = await update({ ttn: digits });

    if (saved) {
      setSavedTtn(digits || null);
      setValue(digits);
      setIsEditing(!digits);
    }
  };

  if (savedTtn && !isEditing) {
    return (
      <div className={styles.view}>
        <span className={styles.label}>ТТН</span>
        <span className={styles.number}>{savedTtn}</span>
        <a
          className={styles.link}
          href={`https://novaposhta.ua/tracking/${savedTtn}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Відстежити ↗
        </a>
        <button
          type="button"
          className={styles.textButton}
          onClick={() => {
            setValue(savedTtn);
            setIsEditing(true);
          }}
        >
          Змінити
        </button>
      </div>
    );
  }

  const message = inputError ?? error;

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <label className={styles.label} htmlFor={inputId}>
        ТТН Нової Пошти
      </label>

      <div className={styles.row}>
        <input
          id={inputId}
          className={message ? `${styles.input} ${styles.inputInvalid}` : styles.input}
          inputMode="numeric"
          autoComplete="off"
          placeholder="14 цифр"
          maxLength={20}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          aria-invalid={Boolean(message)}
        />
        <button type="submit" className={styles.saveButton} disabled={isSaving}>
          {isSaving ? "Зберігаємо…" : "Зберегти"}
        </button>
        {savedTtn && (
          <button
            type="button"
            className={styles.textButton}
            onClick={() => {
              setValue(savedTtn);
              setIsEditing(false);
              setInputError(null);
            }}
          >
            Скасувати
          </button>
        )}
      </div>

      {willBecomeShipped && (
        <span className={styles.hint}>
          Після збереження статус стане «Відправлене»
        </span>
      )}
      {savedTtn && (
        <span className={styles.hint}>
          Щоб прибрати ТТН, очистіть поле й збережіть
        </span>
      )}
      {message && (
        <span className={styles.error} role="alert">
          {message}
        </span>
      )}
    </form>
  );
}

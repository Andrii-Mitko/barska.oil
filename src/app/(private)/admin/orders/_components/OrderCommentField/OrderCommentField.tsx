"use client";

import { useId, useState, type FormEvent } from "react";
import { useOrderUpdate } from "@/hooks/useOrderUpdate";
import styles from "./OrderCommentField.module.css";

interface OrderCommentFieldProps {
  orderId: string;
  comment: string | null;
}

export default function OrderCommentField({
  orderId,
  comment,
}: OrderCommentFieldProps) {
  const textareaId = useId();
  const { update, isSaving, error } = useOrderUpdate(orderId);
  const [savedComment, setSavedComment] = useState(comment ?? "");
  const [value, setValue] = useState(comment ?? "");
  const [isEditing, setIsEditing] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const next = value.trim();

    if (next === savedComment) {
      setIsEditing(false);
      return;
    }

    const saved = await update({ managerComment: next });

    if (saved) {
      setSavedComment(next);
      setValue(next);
      setIsEditing(false);
    }
  };

  if (!isEditing) {
    return savedComment ? (
      <div className={styles.view}>
        <span className={styles.label}>Коментар</span>
        <p className={styles.text}>{savedComment}</p>
        <button
          type="button"
          className={styles.textButton}
          onClick={() => setIsEditing(true)}
        >
          Змінити
        </button>
      </div>
    ) : (
      <button
        type="button"
        className={styles.textButton}
        onClick={() => setIsEditing(true)}
      >
        + Додати коментар
      </button>
    );
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <label className={styles.label} htmlFor={textareaId}>
        Коментар (бачите тільки ви)
      </label>
      <textarea
        id={textareaId}
        className={styles.textarea}
        rows={3}
        maxLength={1000}
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <div className={styles.actions}>
        <button type="submit" className={styles.saveButton} disabled={isSaving}>
          {isSaving ? "Зберігаємо…" : "Зберегти"}
        </button>
        <button
          type="button"
          className={styles.textButton}
          onClick={() => {
            setValue(savedComment);
            setIsEditing(false);
          }}
        >
          Скасувати
        </button>
      </div>
      {error && (
        <span className={styles.error} role="alert">
          {error}
        </span>
      )}
    </form>
  );
}

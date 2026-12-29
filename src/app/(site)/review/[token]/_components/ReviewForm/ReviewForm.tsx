"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { REVIEW_NAME_MAX, REVIEW_TEXT_MAX } from "@/lib/reviews/reviewRules";
import {
  reviewFormSchema,
  type ReviewFormInput,
} from "@/validations/review.schema";
import styles from "./ReviewForm.module.css";

const RATINGS = [1, 2, 3, 4, 5];

interface ReviewFormProps {
  token: string;
}

function readError(data: unknown): string | null {
  return typeof data === "object" &&
    data !== null &&
    "error" in data &&
    typeof data.error === "string"
    ? data.error
    : null;
}

export default function ReviewForm({ token }: ReviewFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ReviewFormInput>({ resolver: zodResolver(reviewFormSchema) });

  const onSubmit = async (data: ReviewFormInput) => {
    setServerError(null);

    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, token }),
      });

      if (response.ok) {
        // Сторінка сама покаже «Дякуємо за відгук»
        router.refresh();
        return;
      }

      const body: unknown = await response.json().catch(() => null);
      setServerError(
        readError(body) ?? "Не вдалося зберегти відгук. Спробуйте ще раз.",
      );
    } catch {
      setServerError("Немає зв'язку із сервером. Перевірте інтернет.");
    }
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)}>
      <Controller
        name="rating"
        control={control}
        render={({ field, fieldState }) => (
          <fieldset className={styles.rating}>
            <legend className={styles.label}>Ваша оцінка</legend>
            <div className={styles.stars}>
              {RATINGS.map((rating) => (
                <label
                  key={rating}
                  className={
                    rating <= (field.value ?? 0)
                      ? `${styles.star} ${styles.starActive}`
                      : styles.star
                  }
                >
                  <input
                    ref={rating === 1 ? field.ref : undefined}
                    className={styles.starInput}
                    type="radio"
                    name={field.name}
                    value={rating}
                    checked={field.value === rating}
                    onChange={() => field.onChange(rating)}
                    aria-label={`${rating} з 5`}
                  />
                  <span aria-hidden="true">★</span>
                </label>
              ))}
            </div>
            {fieldState.error && (
              <span className={styles.error} role="alert">
                Поставте оцінку
              </span>
            )}
          </fieldset>
        )}
      />

      <div className={styles.field}>
        <label className={styles.label} htmlFor="authorName">
          Ім&apos;я, яке побачать на сайті
        </label>
        <input
          id="authorName"
          className={styles.input}
          maxLength={REVIEW_NAME_MAX}
          autoComplete="given-name"
          placeholder="Наприклад: Оксана К."
          {...register("authorName")}
        />
        {errors.authorName && (
          <span className={styles.error} role="alert">
            {errors.authorName.message}
          </span>
        )}
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="text">
          Відгук (необов&apos;язково)
        </label>
        <textarea
          id="text"
          className={`${styles.input} ${styles.textarea}`}
          rows={5}
          maxLength={REVIEW_TEXT_MAX}
          placeholder="Смак, пакування, доставка"
          {...register("text")}
        />
        {errors.text && (
          <span className={styles.error} role="alert">
            {errors.text.message}
          </span>
        )}
      </div>

      {serverError && (
        <p className={styles.error} role="alert">
          {serverError}
        </p>
      )}

      <button className={styles.submit} type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Надсилаємо..." : "Надіслати відгук"}
      </button>
    </form>
  );
}

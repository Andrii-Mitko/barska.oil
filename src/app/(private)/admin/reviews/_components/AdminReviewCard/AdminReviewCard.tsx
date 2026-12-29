"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import RatingStars from "@/components/reviews/RatingStars/RatingStars";
import { useAdminRequest } from "@/hooks/useAdminRequest";
import { formatKyivDateTime } from "@/lib/date/formatKyivDateTime";
import type { ReviewStatus, ReviewView } from "@/types/review";
import styles from "./AdminReviewCard.module.css";

interface AdminReviewCardProps {
  review: ReviewView;
  status: ReviewStatus;
}

const ACTION_LABELS: Record<ReviewStatus, string> = {
  visible: "Повернути на сайт",
  hidden: "Приховати",
  spam: "Спам",
};

function getActions(status: ReviewStatus, hasText: boolean): ReviewStatus[] {
  if (status === "spam") return ["visible"];
  if (status === "hidden") return ["visible", "spam"];
  // Без тексту на сайті видно лише оцінку, приховувати нема чого
  return hasText ? ["hidden", "spam"] : ["spam"];
}

export default function AdminReviewCard({
  review,
  status,
}: AdminReviewCardProps) {
  const router = useRouter();
  const request = useAdminRequest();
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const changeStatus = async (next: ReviewStatus) => {
    setIsSaving(true);
    setError(null);

    const result = await request(`/api/admin/reviews/${review.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });

    if (result.ok) router.refresh();
    else setError(result.message);

    setIsSaving(false);
  };

  return (
    <article className={styles.card}>
      <header className={styles.header}>
        <RatingStars rating={review.rating} />
        <strong>{review.authorName}</strong>
        <span className={styles.meta}>
          {formatKyivDateTime(review.writtenAt)} ·{" "}
          {review.source === "prom" ? "Prom" : "Сайт"}
        </span>
        {status !== "visible" && (
          <span className={styles.status}>
            {status === "hidden" ? "Приховано" : "Спам"}
          </span>
        )}
      </header>

      {review.text ? (
        <p className={styles.text}>{review.text}</p>
      ) : (
        <p className={styles.meta}>Без тексту, на сайті лише в рейтингу</p>
      )}

      {review.productNames.length > 0 && (
        <p className={styles.meta}>{review.productNames.join(", ")}</p>
      )}

      <div className={styles.actions}>
        {getActions(status, Boolean(review.text)).map((action) => (
          <button
            key={action}
            type="button"
            className={styles.button}
            onClick={() => void changeStatus(action)}
            disabled={isSaving}
          >
            {ACTION_LABELS[action]}
          </button>
        ))}
      </div>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </article>
  );
}

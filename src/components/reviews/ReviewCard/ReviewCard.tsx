import RatingStars from "@/components/reviews/RatingStars/RatingStars";
import { formatKyivDay } from "@/lib/date/formatKyivDay";
import type { ReviewView } from "@/types/review";
import styles from "./ReviewCard.module.css";

interface ReviewCardProps {
  review: ReviewView;
  // У блоках на головній і в товарі довгий текст обрізаємо
  isShort?: boolean;
}

export default function ReviewCard({
  review,
  isShort = false,
}: ReviewCardProps) {
  return (
    <article className={styles.card}>
      <header className={styles.header}>
        <span className={styles.author}>{review.authorName}</span>
        <RatingStars rating={review.rating} />
      </header>

      <p
        className={isShort ? `${styles.text} ${styles.textShort}` : styles.text}
      >
        {review.text}
      </p>

      <footer className={styles.footer}>
        {review.productNames.length > 0 && (
          <p>{review.productNames.join(", ")}</p>
        )}
        <p>
          <time dateTime={review.writtenAt}>
            {formatKyivDay(review.writtenAt)}
          </time>
          {review.source === "prom"
            ? " · відгук з Prom.ua"
            : " · підтверджена покупка"}
        </p>
      </footer>
    </article>
  );
}

import { formatRating, formatRatingCount } from "@/lib/reviews/formatRating";
import type { RatingSummary } from "@/types/review";
import styles from "./RatingBadge.module.css";

interface RatingBadgeProps {
  rating: RatingSummary | null | undefined;
  // Куди веде: до відгуків нижче або на сторінку відгуків
  href?: string;
}

export default function RatingBadge({ rating, href }: RatingBadgeProps) {
  if (!rating) return null;

  const content = (
    <>
      <span className={styles.star} aria-hidden="true">
        ★
      </span>
      <span className={styles.value}>
        <span className={styles.srOnly}>Рейтинг </span>
        {formatRating(rating.average)}
      </span>
      <span className={styles.count}>{formatRatingCount(rating.count)}</span>
    </>
  );

  return href ? (
    <a href={href} className={`${styles.badge} ${styles.link}`}>
      {content}
    </a>
  ) : (
    <span className={styles.badge}>{content}</span>
  );
}

import styles from "./RatingStars.module.css";

interface RatingStarsProps {
  rating: number;
}

export default function RatingStars({ rating }: RatingStarsProps) {
  return (
    <span className={styles.stars} role="img" aria-label={`${rating} з 5`}>
      <span aria-hidden="true">{"★".repeat(rating)}</span>
      <span aria-hidden="true" className={styles.empty}>
        {"★".repeat(5 - rating)}
      </span>
    </span>
  );
}

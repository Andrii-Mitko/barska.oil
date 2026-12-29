import Link from "next/link";
import RatingBadge from "@/components/reviews/RatingBadge/RatingBadge";
import ReviewCard from "@/components/reviews/ReviewCard/ReviewCard";
import { REVIEWS_PAGE } from "@/lib/shop/reviewsPage";
import { getReviewStats, getReviews } from "@/services/reviews";
import styles from "./ReviewsSection.module.css";

const REVIEWS_SHOWN = 6;

interface ReviewsSectionProps {
  // Без товару — відгуки про магазин загалом
  productSlug?: string;
}

/** Блок «Вибрані відгуки». Поки відгуків немає, на сторінці його не видно */
export default async function ReviewsSection({
  productSlug,
}: ReviewsSectionProps) {
  const [stats, { reviews }] = await Promise.all([
    getReviewStats(),
    getReviews({ productSlug, limit: REVIEWS_SHOWN }),
  ]);

  if (reviews.length === 0) return null;

  const rating = productSlug ? stats.byProduct[productSlug] : stats.shop;

  return (
    <section
      id="reviews"
      className={styles.section}
      aria-labelledby="reviews-title"
    >
      <header className={styles.header}>
        <h2 id="reviews-title" className={styles.title}>
          Відгуки покупців
        </h2>
        <RatingBadge rating={rating} />
      </header>

      <ul className={styles.list}>
        {reviews.map((review) => (
          <li key={review.id} className={styles.item}>
            <ReviewCard review={review} isShort />
          </li>
        ))}
      </ul>

      <Link href={REVIEWS_PAGE.href} className={styles.link}>
        Більше відгуків
      </Link>
    </section>
  );
}

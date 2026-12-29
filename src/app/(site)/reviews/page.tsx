import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import RatingBadge from "@/components/reviews/RatingBadge/RatingBadge";
import ReviewCard from "@/components/reviews/ReviewCard/ReviewCard";
import { PROM_REVIEWS_URL } from "@/lib/shop/prom";
import { REVIEWS_PAGE } from "@/lib/shop/reviewsPage";
import { getReviewStats, getReviews } from "@/services/reviews";
import styles from "./reviews.module.css";

const PER_PAGE = 12;

export const metadata: Metadata = {
  title: "Відгуки покупців",
  description:
    "Що кажуть покупці про соняшникову олію та роботу магазину «Барська Олія»: відгуки з Prom.ua і нашого сайту.",
  alternates: { canonical: REVIEWS_PAGE.href },
};

interface ReviewsPageProps {
  searchParams: Promise<{ page?: string | string[] }>;
}

function getPageHref(page: number): string {
  return page > 1 ? `${REVIEWS_PAGE.href}?page=${page}` : REVIEWS_PAGE.href;
}

export default async function ReviewsPage({ searchParams }: ReviewsPageProps) {
  const params = await searchParams;
  const page = Number(params.page ?? 1);

  if (!Number.isInteger(page) || page < 1 || page > 1000) notFound();

  const [stats, { reviews, total }] = await Promise.all([
    getReviewStats(),
    getReviews({ limit: PER_PAGE, skip: (page - 1) * PER_PAGE }),
  ]);

  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  if (page > pages) notFound();

  return (
    <div className={styles.page}>
      <div className="container">
        <header className={styles.header}>
          <h1 className={styles.title}>Відгуки</h1>
          <RatingBadge rating={stats.shop} />
        </header>

        <p className={styles.note}>
          Тут вибрані відгуки з Prom.ua та нашого сайту. У рейтингу враховано
          оцінки всіх покупців, навіть якщо їхнього відгуку немає на сторінці.{" "}
          <a href={PROM_REVIEWS_URL} target="_blank" rel="noopener noreferrer">
            Усі відгуки на Prom.ua
          </a>
        </p>

        {reviews.length === 0 ? (
          <p>Відгуків поки немає.</p>
        ) : (
          <ul className={styles.list}>
            {reviews.map((review) => (
              <li key={review.id}>
                <ReviewCard review={review} />
              </li>
            ))}
          </ul>
        )}

        {pages > 1 && (
          <nav className={styles.pagination} aria-label="Сторінки відгуків">
            {page > 1 && (
              <Link href={getPageHref(page - 1)} className={styles.pageLink}>
                ← Новіші
              </Link>
            )}
            <span className={styles.current}>
              {page} з {pages}
            </span>
            {page < pages && (
              <Link href={getPageHref(page + 1)} className={styles.pageLink}>
                Старіші →
              </Link>
            )}
          </nav>
        )}
      </div>
    </div>
  );
}

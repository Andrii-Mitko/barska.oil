import Link from "next/link";
import { connectToDatabase } from "@/lib/db/mongodb";
import {
  REVIEWS_PER_PAGE,
  REVIEW_FILTERS,
  getAdminReviews,
  isReviewFilter,
  type ReviewFilter,
} from "@/services/adminReviews";
import { getPromSyncState } from "@/services/promReviews";
import AdminReviewCard from "./_components/AdminReviewCard/AdminReviewCard";
import PromSyncButton from "./_components/PromSyncButton/PromSyncButton";
import styles from "./reviews.module.css";

export const dynamic = "force-dynamic";

const FILTER_LABELS: Record<ReviewFilter, string> = {
  shown: "На сайті",
  low: "Оцінка 1–3",
  hidden: "Приховані",
  spam: "Спам",
  all: "Усі",
};

interface AdminReviewsPageProps {
  searchParams: Promise<{ filter?: string; page?: string }>;
}

function getHref(filter: ReviewFilter, page = 1): string {
  return `/admin/reviews?filter=${filter}${page > 1 ? `&page=${page}` : ""}`;
}

export default async function AdminReviewsPage({
  searchParams,
}: AdminReviewsPageProps) {
  const params = await searchParams;
  const filter = isReviewFilter(params.filter) ? params.filter : "shown";
  const page = Math.max(1, Math.trunc(Number(params.page)) || 1);

  await connectToDatabase();

  const [{ reviews, counts }, syncState] = await Promise.all([
    getAdminReviews(filter, page),
    getPromSyncState(),
  ]);

  const pages = Math.max(1, Math.ceil(counts[filter] / REVIEWS_PER_PAGE));

  return (
    <div>
      <h1 className={styles.title}>Відгуки</h1>

      <PromSyncButton
        checkedAt={syncState?.checkedAt.toISOString() ?? null}
        error={syncState?.error ?? null}
        isFullyLoaded={syncState?.isFullyLoaded ?? false}
      />

      <nav className={styles.tabs} aria-label="Фільтр відгуків">
        {REVIEW_FILTERS.map((key) => (
          <Link
            key={key}
            href={getHref(key)}
            className={
              key === filter ? `${styles.tab} ${styles.tabActive}` : styles.tab
            }
            aria-current={key === filter ? "page" : undefined}
          >
            {FILTER_LABELS[key]}
            <span className={styles.count}>{counts[key]}</span>
          </Link>
        ))}
      </nav>

      <p className={styles.hint}>
        <strong>Приховати</strong>: текст зникне з сайту, оцінка лишиться в
        рейтингу. <strong>Спам</strong>: зникне і текст, і оцінка. Це для мату,
        реклами та відгуків не про ваш магазин.
      </p>

      {reviews.length === 0 ? (
        <p className={styles.empty}>Тут поки порожньо.</p>
      ) : (
        <div className={styles.list}>
          {reviews.map((review) => (
            <AdminReviewCard
              key={String(review._id)}
              review={{
                id: String(review._id),
                source: review.source,
                authorName: review.authorName,
                rating: review.rating,
                text: review.text ?? "",
                productNames: review.productNames,
                writtenAt: review.writtenAt.toISOString(),
              }}
              status={review.status}
            />
          ))}
        </div>
      )}

      {pages > 1 && (
        <nav className={styles.pagination} aria-label="Сторінки">
          {page > 1 && <Link href={getHref(filter, page - 1)}>← Новіші</Link>}
          <span>
            {page} з {pages}
          </span>
          {page < pages && (
            <Link href={getHref(filter, page + 1)}>Старіші →</Link>
          )}
        </nav>
      )}
    </div>
  );
}

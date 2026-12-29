import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import RatingStars from "@/components/reviews/RatingStars/RatingStars";
import { connectToDatabase } from "@/lib/db/mongodb";
import { REVIEWS_PAGE } from "@/lib/shop/reviewsPage";
import { getReviewInvite } from "@/services/siteReviews";
import ReviewForm from "./_components/ReviewForm/ReviewForm";
import styles from "./review.module.css";

export const metadata: Metadata = {
  title: "Ваш відгук",
  robots: { index: false, follow: false },
  // Особисте посилання не передаємо іншим сайтам
  referrer: "no-referrer",
};

interface ReviewPageProps {
  params: Promise<{ token: string }>;
}

export default async function ReviewPage({ params }: ReviewPageProps) {
  const { token } = await params;

  await connectToDatabase();
  const invite = await getReviewInvite(token);

  if (invite.state === "not-found") notFound();

  return (
    <div className={styles.page}>
      <div className={`container ${styles.inner}`}>
        {invite.state === "ready" && (
          <>
            <h1 className={styles.title}>Як вам покупка?</h1>
            <ul className={styles.items}>
              {invite.order.items.map((item) => (
                <li key={item.productSlug}>{item.productName}</li>
              ))}
            </ul>
            <ReviewForm token={token} />
          </>
        )}

        {invite.state === "too-early" && (
          <>
            <h1 className={styles.title}>Ще трохи зарано</h1>
            <p>Відгук можна залишити, коли отримаєте замовлення.</p>
          </>
        )}

        {invite.state === "done" && (
          <>
            <h1 className={styles.title}>Дякуємо за відгук!</h1>
            <p>
              Ваша оцінка: <RatingStars rating={invite.rating} />
            </p>
            <Link href={REVIEWS_PAGE.href} className={styles.link}>
              Відгуки інших покупців
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

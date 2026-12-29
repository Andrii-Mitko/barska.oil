import { LOW_RATING_MAX } from "@/lib/reviews/reviewRules";
import {
  parsePromReviews,
  type PromReview,
} from "@/lib/reviews/parsePromReviews";
import { PROM_PRODUCT_SLUGS, PROM_REVIEWS_URL } from "@/lib/shop/prom";
import { PromReviewSync, type IPromReviewSync } from "@/models/PromReviewSync";
import { Review } from "@/models/Review";

const SYNC_ID = "prom";
const FETCH_TIMEOUT_MS = 10_000;
// Не поспішаємо, щоб не навантажувати Prom
const PAGE_PAUSE_MS = 300;

export interface PromSyncResult {
  added: number;
  // Нові відгуки з оцінкою 1–3: їх варто переглянути
  addedLow: number;
  // false — перше завантаження ще не закінчили, треба викликати ще раз
  isFullyLoaded: boolean;
  isFirstLoad: boolean;
}

async function fetchPage(page: number) {
  const url = page > 1 ? `${PROM_REVIEWS_URL}/page_${page}` : PROM_REVIEWS_URL;
  const response = await fetch(url, {
    cache: "no-store",
    headers: { "Accept-Language": "uk" },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`Prom відповів помилкою ${response.status}`);
  }

  return parsePromReviews(await response.text());
}

/**
 * Додає лише нові відгуки. Ті, що вже є в базі, не чіпаємо зовсім:
 * приховане або позначене як спам не повернеться на сайт.
 */
async function saveNewReviews(reviews: PromReview[]): Promise<PromReview[]> {
  const result = await Review.bulkWrite(
    reviews.map((review) => ({
      updateOne: {
        filter: { promKey: review.promKey },
        update: {
          $setOnInsert: {
            source: "prom",
            authorName: review.authorName,
            rating: review.rating,
            ...(review.text ? { text: review.text } : {}),
            productNames: review.products.map(({ name }) => name),
            productSlugs: review.products
              .map(({ id }) => PROM_PRODUCT_SLUGS[id])
              .filter(Boolean),
            status: "visible",
            writtenAt: review.writtenAt,
          },
        },
        upsert: true,
      },
    })),
  );

  return Object.keys(result.upsertedIds).map((index) => reviews[Number(index)]);
}

// Останню сторінку не рахуємо, вона майже завжди неповна
async function hasGaps(lastPage: number, perPage: number): Promise<boolean> {
  const saved = await Review.countDocuments({ source: "prom" });
  return saved < (lastPage - 1) * perPage;
}

async function saveState(state: Partial<IPromReviewSync>): Promise<void> {
  const { error, ...rest } = state;

  await PromReviewSync.updateOne(
    { _id: SYNC_ID },
    {
      $set: { ...rest, checkedAt: new Date(), ...(error ? { error } : {}) },
      ...(error ? {} : { $unset: { error: 1 } }),
    },
    { upsert: true },
  );
}

export async function getPromSyncState(): Promise<IPromReviewSync | null> {
  return PromReviewSync.findById(SYNC_ID).lean<IPromReviewSync>();
}

/**
 * Перший раз проходить усі сторінки відгуків на Prom (частинами, якщо не
 * вистачає часу), далі — лише найновіші, доки не дійде до вже знайомих.
 */
export async function syncPromReviews({
  timeBudgetMs,
}: {
  timeBudgetMs: number;
}): Promise<PromSyncResult> {
  const deadline = Date.now() + timeBudgetMs;
  const state = await getPromSyncState();
  let isFirstLoad = !state?.isFullyLoaded;

  let page = isFirstLoad ? (state?.nextPage ?? 1) : 1;
  let isFullyLoaded = !isFirstLoad;
  let added = 0;
  let addedLow = 0;

  try {
    while (true) {
      const { reviews, lastPage } = await fetchPage(page);
      const fresh = await saveNewReviews(reviews);

      // У базі помітно менше, ніж на Prom: минулого разу завантажили не все
      if (!isFirstLoad && (await hasGaps(lastPage, reviews.length))) {
        isFirstLoad = true;
        isFullyLoaded = false;
      }

      added += fresh.length;
      addedLow += fresh.filter(({ rating }) => rating <= LOW_RATING_MAX).length;

      if (page >= lastPage) {
        isFullyLoaded = true;
        break;
      }

      if (!isFirstLoad && fresh.length === 0) break;

      page += 1;
      if (Date.now() >= deadline) break;

      await new Promise((resolve) => setTimeout(resolve, PAGE_PAUSE_MS));
    }
  } catch (error) {
    // Що встигли — збережено. Наступного разу продовжимо з цієї сторінки
    await saveState({
      nextPage: page,
      isFullyLoaded,
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }

  await saveState({ nextPage: page, isFullyLoaded });

  return { added, addedLow, isFullyLoaded, isFirstLoad };
}

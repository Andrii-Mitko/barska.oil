import { parse, type HTMLElement } from "node-html-parser";
import { z } from "zod";
import { parseKyivDateTime } from "@/lib/date/parseKyivDateTime";
import { REVIEW_TEXT_MAX } from "@/lib/reviews/reviewRules";

export interface PromReview {
  promKey: string;
  authorName: string;
  rating: number;
  text?: string;
  products: { id: string; name: string }[];
  writtenAt: Date;
}

interface PromReviewsPage {
  reviews: PromReview[];
  lastPage: number;
}

const productsSchema = z.array(
  z.object({ id: z.coerce.string(), name: z.string() }),
);

// «ОКСАНА К.» → «Оксана К.»
function tidyName(name: string): string {
  return name.replace(
    /\p{Lu}{2,}/gu,
    (word) => word[0] + word.slice(1).toLowerCase(),
  );
}

function readText(item: HTMLElement): string | undefined {
  // Лише прямий нащадок: глибше лежать відповіді на відгук
  const node = item.childNodes.find(
    (child): child is HTMLElement =>
      "classList" in child &&
      (child as HTMLElement).classList.contains("b-comments__text"),
  );

  if (!node) return undefined;

  node.querySelectorAll("br").forEach((br) => br.replaceWith("\n"));

  const text = node.text
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, REVIEW_TEXT_MAX);

  return text || undefined;
}

function readProducts(item: HTMLElement): PromReview["products"] {
  const raw = item
    .querySelector("[data-reviews-products]")
    ?.getAttribute("data-reviews-products");

  if (!raw) return [];

  try {
    const parsed = productsSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

function readReview(item: HTMLElement): PromReview | null {
  const name = item
    .querySelector(".b-comments__author-name")
    ?.text.replace(/\s+/g, " ")
    .trim();
  const datetime = item.querySelector("time")?.getAttribute("datetime");
  const ratingTitle = item
    .querySelector(".b-rating__bar")
    ?.getAttribute("title");

  const rating = Number(ratingTitle?.match(/([1-5]) з 5/)?.[1]);
  const writtenAt = datetime ? parseKyivDateTime(datetime) : null;

  if (!name || !writtenAt || !rating) return null;

  return {
    promKey: `${datetime}|${name}`,
    authorName: tidyName(name),
    rating,
    text: readText(item),
    products: readProducts(item),
    writtenAt,
  };
}

// Посилання на сторінки Prom малює скриптом, тому в HTML є лише їхня кількість
function readLastPage(root: HTMLElement): number {
  const lastPage = Number(
    root
      .querySelector("[data-pagination-pages-count]")
      ?.getAttribute("data-pagination-pages-count"),
  );

  if (Number.isInteger(lastPage) && lastPage > 0) return lastPage;

  // Наступна сторінка є, а скільки їх — не зрозуміли. Мовчки зупинятися не можна
  if (root.querySelector('link[rel="next"]')) {
    throw new Error(
      "Prom змінив сторінку відгуків, не видно, скільки сторінок",
    );
  }

  return 1;
}

/** Розбирає сторінку «Відгуки про компанію» на Prom. Кидає помилку, якщо Prom її змінив */
export function parsePromReviews(html: string): PromReviewsPage {
  const root = parse(html);
  const items = root.querySelectorAll("li.b-comments__item");
  const reviews = items
    .map(readReview)
    .filter((review): review is PromReview => review !== null);

  if (reviews.length < items.length) {
    console.error(
      `Prom: не розібрали ${items.length - reviews.length} з ${items.length} відгуків`,
    );
  }

  // Краще зупинитися й сказати, ніж мовчки втрачати відгуки
  if (reviews.length <= items.length / 2) {
    throw new Error("Prom змінив сторінку відгуків, не можемо її прочитати");
  }

  return { reviews, lastPage: readLastPage(root) };
}

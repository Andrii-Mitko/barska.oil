import { describe, expect, it, vi } from "vitest";
import { parsePromReviews } from "@/lib/reviews/parsePromReviews";

// Розмітка — як на сторінці відгуків Prom, імена вигадані
function item({
  name = "ТЕСТОВА О.",
  datetime = "2026-12-28T17:42:40",
  rating = "Рейтинг 5 з 5",
  text = "",
  extra = "",
}: Partial<
  Record<"name" | "datetime" | "rating" | "text" | "extra", string>
> = {}): string {
  return `<li class="b-comments__item"><strong class="b-comments__author-name" title="${name}" data-qaid="author_name">${name}</strong><time class="b-comments__date" datetime="${datetime}" data-qaid="review_date">28.12.2026</time><span class="b-deal-confirm">Угода на маркетплейсі Prom.ua</span><div class="b-comments__rating b-rating"><div class="b-rating__bar-wrap"><span class="b-rating__bar" style="width:100%" title="${rating}"></span></div><span class="b-rating__state">Відмінно</span></div>${text && `<p class="b-comments__text" data-qaid="review_text">${text}</p>`}<div class="b-comments__answer" data-bazooka="CompanyReviewsProducts" data-reviews-products="[{&#34;id&#34;: 2688535394, &#34;name&#34;: &#34;\\u041e\\u043b\\u0456\\u044f 5 \\u043b&#34;, &#34;url&#34;: &#34;/ua/p2688535394.html&#34;}]"></div><div class="b-comments__answer"><ul class="b-comments-tags"><li class="b-comments-tags__item" data-tag-title="Швидко відправили"></li></ul></div>${extra}</li>`;
}

// Посилань на сторінки в HTML немає, їх малює скрипт Prom
const PAGER = `<div class='b-pager '>
  <div data-bazooka="Paginator"
   data-pagination-pages-count="84"
   data-pagination-current-page="1"
   data-pagination-per-page="10"
   data-pagination-url-pattern="/ua/testimonials/page_0"
  ></div>
</div>`;

function page(...items: string[]): string {
  return `<html><head><link rel="next" href="https://shop.prom.ua/ua/testimonials/page_2"/></head><body><ul class="b-comments__list">${items.join("")}</ul>${PAGER}</body></html>`;
}

describe("parsePromReviews", () => {
  it("читає ім'я, оцінку, товар, дату за Києвом і кількість сторінок", () => {
    const { reviews, lastPage } = parsePromReviews(page(item()));

    expect(lastPage).toBe(84);
    expect(reviews).toEqual([
      {
        promKey: "2026-12-28T17:42:40|ТЕСТОВА О.",
        authorName: "Тестова О.",
        rating: 5,
        text: undefined,
        products: [{ id: "2688535394", name: "Олія 5 л" }],
        writtenAt: new Date("2026-12-28T15:42:40Z"),
      },
    ]);
  });

  it("зберігає рядки тексту і не плутає відгук з відповіддю на нього", () => {
    const { reviews } = parsePromReviews(
      page(
        item({
          rating: "Рейтинг 1 з 5",
          text: "Перший рядок. <br>Другий &amp; третій",
          extra:
            '<ul class="b-comments__feedback"><li class="b-comments__feedback-item"><p class="b-comments__text">Відповідь</p></li></ul>',
        }),
        item({
          datetime: "2026-07-01T12:00:00",
          extra:
            '<ul class="b-comments__feedback"><li class="b-comments__feedback-item"><p class="b-comments__text">Відповідь</p></li></ul>',
        }),
      ),
    );

    expect(reviews[0]).toMatchObject({
      rating: 1,
      text: "Перший рядок.\nДругий & третій",
    });
    expect(reviews[1].text).toBeUndefined();
    // Влітку Київ — UTC+3
    expect(reviews[1].writtenAt).toEqual(new Date("2026-07-01T09:00:00Z"));
  });

  it("один незрозумілий відгук пропускає, решту зберігає", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    const { reviews } = parsePromReviews(
      page(item(), item({ rating: "" }), item({ name: "Інша Т." })),
    );

    expect(reviews).toHaveLength(2);
  });

  it("зупиняється, якщо Prom змінив сторінку", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => parsePromReviews("<html><body></body></html>")).toThrow();
    expect(() => parsePromReviews(page(item({ rating: "5/5" })))).toThrow();
  });

  it("без кількості сторінок не вдає, що сторінка одна", () => {
    expect(() => parsePromReviews(page(item()).replace(PAGER, ""))).toThrow(
      "скільки сторінок",
    );
  });

  it("єдину сторінку без перемикача читає спокійно", () => {
    const html = `<ul>${item()}</ul>`;

    expect(parsePromReviews(html).lastPage).toBe(1);
  });
});

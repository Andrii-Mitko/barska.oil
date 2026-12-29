import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PromReview } from "@/lib/reviews/parsePromReviews";
import { syncPromReviews } from "@/services/promReviews";

const db = vi.hoisted(() => ({
  bulkWrite: vi.fn(),
  countDocuments: vi.fn(),
  findById: vi.fn(),
  updateOne: vi.fn(),
}));
const prom = vi.hoisted(() => ({ parsePromReviews: vi.fn() }));

vi.mock("@/models/Review", () => ({
  Review: { bulkWrite: db.bulkWrite, countDocuments: db.countDocuments },
}));
vi.mock("@/models/PromReviewSync", () => ({
  PromReviewSync: { findById: db.findById, updateOne: db.updateOne },
}));
vi.mock("@/lib/reviews/parsePromReviews", () => prom);

function review(rating = 5): PromReview {
  return {
    promKey: `key-${rating}`,
    authorName: "Тест Т.",
    rating,
    products: [
      { id: "2688535394", name: "Олія 5 л" },
      { id: "999", name: "Новий товар" },
    ],
    writtenAt: new Date("2026-12-28T10:00:00Z"),
  };
}

function setState(state: { isFullyLoaded: boolean; nextPage: number } | null) {
  db.findById.mockReturnValue({ lean: () => Promise.resolve(state) });
}

const fetchMock = vi.fn();

function fetchedPages(): string[] {
  return fetchMock.mock.calls.map(
    ([url]) => String(url).split("/testimonials")[1] || "/page_1",
  );
}

describe("syncPromReviews", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockImplementation(() => Promise.resolve(new Response("html")));
    db.updateOne.mockResolvedValue({});
    db.countDocuments.mockResolvedValue(838);
  });

  it("новий відгук додає, а той, що вже є в базі, не чіпає", async () => {
    setState({ isFullyLoaded: true, nextPage: 1 });
    prom.parsePromReviews.mockReturnValue({
      reviews: [review()],
      lastPage: 1,
    });
    db.bulkWrite.mockResolvedValue({ upsertedIds: {} });

    await syncPromReviews({ timeBudgetMs: 1000 });

    const [[{ updateOne }]] = db.bulkWrite.mock.calls[0];
    // Лише $setOnInsert: приховане не стане знову видимим
    expect(Object.keys(updateOne.update)).toEqual(["$setOnInsert"]);
    expect(updateOne.upsert).toBe(true);
    expect(updateOne.update.$setOnInsert).toMatchObject({
      status: "visible",
      productNames: ["Олія 5 л", "Новий товар"],
      productSlugs: ["oliya-sonyashnykova-rafinovana-5l"],
    });
  });

  it("щодня читає лише до перших знайомих відгуків і рахує низькі оцінки", async () => {
    setState({ isFullyLoaded: true, nextPage: 84 });
    prom.parsePromReviews.mockReturnValue({
      reviews: [review(5), review(1)],
      lastPage: 84,
    });
    db.bulkWrite
      .mockResolvedValueOnce({ upsertedIds: { 0: "a", 1: "b" } })
      .mockResolvedValueOnce({ upsertedIds: {} });

    const result = await syncPromReviews({ timeBudgetMs: 5000 });

    expect(fetchedPages()).toEqual(["/page_1", "/page_2"]);
    expect(result).toEqual({
      added: 2,
      addedLow: 1,
      isFullyLoaded: true,
      isFirstLoad: false,
    });
  });

  it("перше завантаження без часу зупиняється і запам'ятовує сторінку", async () => {
    setState({ isFullyLoaded: false, nextPage: 40 });
    prom.parsePromReviews.mockReturnValue({
      reviews: [review()],
      lastPage: 84,
    });
    db.bulkWrite.mockResolvedValue({ upsertedIds: {} });

    const result = await syncPromReviews({ timeBudgetMs: 0 });

    expect(fetchedPages()).toEqual(["/page_40"]);
    expect(result.isFullyLoaded).toBe(false);
    expect(db.updateOne.mock.calls[0][1].$set).toMatchObject({
      nextPage: 41,
      isFullyLoaded: false,
    });
  });

  it("якщо в базі менше, ніж на Prom, довантажує решту", async () => {
    setState({ isFullyLoaded: true, nextPage: 1 });
    db.countDocuments.mockResolvedValue(1);
    db.bulkWrite.mockResolvedValue({ upsertedIds: {} });
    prom.parsePromReviews.mockReturnValue({
      reviews: [review()],
      lastPage: 3,
    });

    const result = await syncPromReviews({ timeBudgetMs: 5000 });

    // Перша сторінка вся знайома, але зупинятися рано
    expect(fetchedPages()).toEqual(["/page_1", "/page_2", "/page_3"]);
    expect(result).toMatchObject({ isFullyLoaded: true, isFirstLoad: true });
  });

  it("помилку Prom записує для адмінки", async () => {
    setState({ isFullyLoaded: true, nextPage: 1 });
    fetchMock.mockImplementation(() =>
      Promise.resolve(new Response("", { status: 503 })),
    );

    await expect(syncPromReviews({ timeBudgetMs: 1000 })).rejects.toThrow(
      "503",
    );
    expect(db.updateOne.mock.calls[0][1].$set).toMatchObject({
      isFullyLoaded: true,
      error: "Prom відповів помилкою 503",
    });
  });
});

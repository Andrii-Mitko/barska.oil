import { describe, expect, it, vi } from "vitest";
import { OrderPricingError, priceOrderItems } from "@/services/orderPricing";

const db = vi.hoisted(() => ({
  productFind: vi.fn(),
  feedFind: vi.fn(),
  makukhaFindOne: vi.fn(),
}));

vi.mock("@/models/Product", () => ({ Product: { find: db.productFind } }));
vi.mock("@/models/Feed", () => ({ Feed: { find: db.feedFind } }));
vi.mock("@/models/Makukha", () => ({
  Makukha: { findOne: db.makukhaFindOne },
}));

interface LeanQuery<T> {
  select: () => LeanQuery<T>;
  lean: () => Promise<T>;
}

function leanQuery<T>(value: T): LeanQuery<T> {
  const query: LeanQuery<T> = {
    select: () => query,
    lean: () => Promise.resolve(value),
  };
  return query;
}

interface ProductRow {
  slug: string;
  name: string;
  price: number;
  inStock: boolean;
  weightKg?: number;
  volumeMl?: number;
}

interface MakukhaRow {
  name: string;
  pricePerKg: number;
  inStock: boolean;
}

const oil5l: ProductRow = { slug: "oliya-5l", name: "Олія 5 л", price: 350, inStock: true };
const oil1l: ProductRow = { slug: "oliya-1l", name: "Олія 1 л", price: 80, inStock: true };
const feed: ProductRow = {
  slug: "kombikorm",
  name: "Комбікорм",
  price: 450,
  inStock: true,
  weightKg: 25,
};
const makukha: MakukhaRow = { name: "Макуха", pricePerKg: 12.5, inStock: true };

function setDatabase({
  products = [],
  feeds = [],
  makukhaRow = null,
}: {
  products?: ProductRow[];
  feeds?: ProductRow[];
  makukhaRow?: MakukhaRow | null;
}) {
  db.productFind.mockReturnValue(leanQuery(products));
  db.feedFind.mockReturnValue(leanQuery(feeds));
  db.makukhaFindOne.mockReturnValue(leanQuery(makukhaRow));
}

async function pricingError(promise: Promise<unknown>): Promise<OrderPricingError> {
  const error = await promise.catch((reason: unknown) => reason);
  expect(error).toBeInstanceOf(OrderPricingError);
  return error as OrderPricingError;
}

describe("priceOrderItems", () => {
  it("рахує суму за цінами з бази", async () => {
    setDatabase({ products: [oil5l, oil1l] });

    const result = await priceOrderItems([
      { productSlug: "oliya-5l", quantity: 2 },
      { productSlug: "oliya-1l", quantity: 1 },
    ]);

    expect(result.totalSum).toBe(780);
    expect(result.items[0]).toEqual({
      productSlug: "oliya-5l",
      productName: "Олія 5 л",
      quantity: 2,
      pricePerUnit: 350,
      unit: "шт",
    });
  });

  it("складає кількість, якщо товар прийшов кількома рядками", async () => {
    setDatabase({ products: [oil5l] });

    const result = await priceOrderItems([
      { productSlug: "oliya-5l", quantity: 1 },
      { productSlug: "oliya-5l", quantity: 2 },
    ]);

    expect(result.items).toHaveLength(1);
    expect(result.items[0].quantity).toBe(3);
    expect(result.totalSum).toBe(1050);
  });

  it("не продає товар, якого немає в наявності", async () => {
    setDatabase({ products: [{ ...oil5l, inStock: false }, oil1l] });

    const error = await pricingError(
      priceOrderItems([
        { productSlug: "oliya-5l", quantity: 1 },
        { productSlug: "oliya-1l", quantity: 1 },
      ]),
    );

    expect(error.unavailable).toEqual([
      { productSlug: "oliya-5l", productName: "Олія 5 л" },
    ]);
  });

  it("не продає товар з ціною 0", async () => {
    setDatabase({ products: [{ ...oil5l, price: 0 }] });

    const error = await pricingError(
      priceOrderItems([{ productSlug: "oliya-5l", quantity: 1 }]),
    );

    expect(error.unavailable).toHaveLength(1);
  });

  it("видалений з адмінки товар позначає як невідомий", async () => {
    setDatabase({});

    const error = await pricingError(
      priceOrderItems([{ productSlug: "vydalenyi", quantity: 1 }]),
    );

    expect(error.unavailable).toEqual([
      { productSlug: "vydalenyi", productName: "Невідомий товар" },
    ]);
  });

  it("макуху рахує в кілограмах", async () => {
    setDatabase({ makukhaRow: makukha });

    const result = await priceOrderItems([{ productSlug: "makukha", quantity: 3 }]);

    expect(result.items[0]).toMatchObject({ unit: "кг", pricePerUnit: 12.5 });
    expect(result.totalSum).toBe(37.5);
  });

  it("не запитує макуху, якщо її немає в кошику", async () => {
    setDatabase({ products: [oil5l] });

    await priceOrderItems([{ productSlug: "oliya-5l", quantity: 1 }]);

    expect(db.makukhaFindOne).not.toHaveBeenCalled();
  });

  it("для комбікорму передає вагу мішка", async () => {
    setDatabase({ feeds: [feed] });

    const result = await priceOrderItems([{ productSlug: "kombikorm", quantity: 2 }]);

    expect(result.items[0]).toMatchObject({ weightKg: 25, unit: "шт" });
    expect(result.totalSum).toBe(900);
  });

  it("рахує вагу замовлення за даними з бази", async () => {
    setDatabase({
      products: [{ ...oil5l, volumeMl: 5000 }],
      feeds: [feed],
      makukhaRow: makukha,
    });

    const result = await priceOrderItems([
      { productSlug: "oliya-5l", quantity: 2 },
      { productSlug: "kombikorm", quantity: 1 },
      { productSlug: "makukha", quantity: 3 },
    ]);

    expect(result.weightKg).toBe(38);
  });

  it("прибирає хвости дробових чисел у сумі", async () => {
    setDatabase({ products: [{ ...oil1l, price: 0.1 }] });

    const result = await priceOrderItems([{ productSlug: "oliya-1l", quantity: 3 }]);

    expect(result.totalSum).toBe(0.3);
  });
});

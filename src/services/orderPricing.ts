import { estimateCartWeightKg } from "@/lib/cart/cartWeight";
import { Product } from "@/models/Product";
import { Feed } from "@/models/Feed";
import { Makukha } from "@/models/Makukha";
import type { IProduct } from "@/types/product";
import type { IFeed } from "@/types/feed";
import type { IMakukha } from "@/types/makukha";
import type { OrderItem } from "@/types/order";
import type { OrderItemRequest } from "@/validations/order.schema";
import { isSellablePrice } from "@/validations/price.schema";

// Макуха в базі одна, у кошик вона потрапляє з цим slug
const MAKUKHA_SLUG = "makukha";

export interface UnavailableItem {
  productSlug: string;
  productName: string;
}

export class OrderPricingError extends Error {
  readonly unavailable: UnavailableItem[];

  constructor(message: string, unavailable: UnavailableItem[]) {
    super(message);
    this.name = "OrderPricingError";
    this.unavailable = unavailable;
  }
}

interface PricedOrder {
  items: OrderItem[];
  totalSum: number;
  weightKg: number;
}

// Якщо один товар прийшов кількома рядками — складаємо кількість
function mergeDuplicates(items: OrderItemRequest[]): Map<string, number> {
  const quantities = new Map<string, number>();

  for (const item of items) {
    const current = quantities.get(item.productSlug) ?? 0;
    quantities.set(item.productSlug, current + item.quantity);
  }

  return quantities;
}

/**
 * Рахує замовлення за цінами з бази.
 * Ціни від клієнта не використовуються взагалі.
 * Кидає OrderPricingError, якщо товару немає, він не в наявності
 * або в базі в нього нульова ціна (такий товар не продаємо).
 */
export async function priceOrderItems(
  requested: OrderItemRequest[],
): Promise<PricedOrder> {
  const quantities = mergeDuplicates(requested);
  const slugs = [...quantities.keys()];

  const [products, feeds, makukha] = await Promise.all([
    Product.find({ slug: { $in: slugs } })
      .select("slug name price inStock volumeMl")
      .lean() as unknown as Promise<
      Pick<IProduct, "slug" | "name" | "price" | "inStock" | "volumeMl">[]
    >,
    Feed.find({ slug: { $in: slugs } })
      .select("slug name price inStock weightKg")
      .lean() as unknown as Promise<
      Pick<IFeed, "slug" | "name" | "price" | "inStock" | "weightKg">[]
    >,
    slugs.includes(MAKUKHA_SLUG)
      ? (Makukha.findOne()
          .select("name pricePerKg inStock")
          .lean() as unknown as Promise<Pick<
          IMakukha,
          "name" | "pricePerKg" | "inStock"
        > | null>)
      : Promise.resolve(null),
  ]);

  const productsBySlug = new Map(products.map((p) => [p.slug, p]));
  const feedsBySlug = new Map(feeds.map((f) => [f.slug, f]));

  const items: OrderItem[] = [];
  const unavailable: UnavailableItem[] = [];

  for (const [slug, quantity] of quantities) {
    const product = productsBySlug.get(slug);

    if (product) {
      if (!product.inStock || !isSellablePrice(product.price)) {
        unavailable.push({ productSlug: slug, productName: product.name });
        continue;
      }

      items.push({
        productSlug: slug,
        productName: product.name,
        quantity,
        pricePerUnit: product.price,
        unit: "шт",
      });
      continue;
    }

    const feed = feedsBySlug.get(slug);

    if (feed) {
      if (!feed.inStock || !isSellablePrice(feed.price)) {
        unavailable.push({ productSlug: slug, productName: feed.name });
        continue;
      }

      items.push({
        productSlug: slug,
        productName: feed.name,
        quantity,
        pricePerUnit: feed.price,
        unit: "шт",
        weightKg: feed.weightKg,
      });
      continue;
    }

    if (slug === MAKUKHA_SLUG && makukha) {
      if (!makukha.inStock || !isSellablePrice(makukha.pricePerKg)) {
        unavailable.push({ productSlug: slug, productName: makukha.name });
        continue;
      }

      items.push({
        productSlug: slug,
        productName: makukha.name,
        quantity,
        pricePerUnit: makukha.pricePerKg,
        unit: "кг",
      });
      continue;
    }

    // Товар видалили з адмінки, а в кошику він ще лежить
    unavailable.push({ productSlug: slug, productName: "Невідомий товар" });
  }

  if (unavailable.length > 0) {
    throw new OrderPricingError(
      "Деяких товарів уже немає в наявності. Оновіть кошик і спробуйте ще раз.",
      unavailable,
    );
  }

  const rawTotal = items.reduce(
    (sum, item) => sum + item.pricePerUnit * item.quantity,
    0,
  );

  // Прибираємо хвости на кшталт 0.30000000000000004
  const totalSum = Math.round(rawTotal * 100) / 100;

  const weightKg = estimateCartWeightKg(
    items.map((item) => ({
      ...item,
      volumeMl: productsBySlug.get(item.productSlug)?.volumeMl,
    })),
  );

  return { items, totalSum, weightKg };
}

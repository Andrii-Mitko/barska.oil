import { Product } from "@/models/Product";
import { Feed } from "@/models/Feed";
import { Makukha } from "@/models/Makukha";
import type { CartItem } from "@/types/cart";
import type { IProduct } from "@/types/product";
import type { IFeed } from "@/types/feed";
import type { IMakukha } from "@/types/makukha";
import type { OrderItem } from "@/types/order";
import { isSellablePrice } from "@/validations/price.schema";

const MAKUKHA_SLUG = "makukha";

interface RepeatResult {
  items: CartItem[];
  unavailable: string[];
}

/**
 * Товари з минулого замовлення за поточними цінами.
 * Те, чого вже немає в наявності, повертаємо окремим списком.
 */
export async function getRepeatCartItems(
  orderItems: OrderItem[],
): Promise<RepeatResult> {
  const slugs = orderItems.map((item) => item.productSlug);

  const [products, feeds, makukha] = await Promise.all([
    Product.find({ slug: { $in: slugs } })
      .select("slug name price inStock images volumeMl")
      .lean() as unknown as Promise<
      Pick<IProduct, "slug" | "name" | "price" | "inStock" | "images" | "volumeMl">[]
    >,
    Feed.find({ slug: { $in: slugs } })
      .select("slug name price inStock images weightKg")
      .lean() as unknown as Promise<
      Pick<IFeed, "slug" | "name" | "price" | "inStock" | "images" | "weightKg">[]
    >,
    slugs.includes(MAKUKHA_SLUG)
      ? (Makukha.findOne()
          .select("name pricePerKg inStock image")
          .lean() as unknown as Promise<Pick<
          IMakukha,
          "name" | "pricePerKg" | "inStock" | "image"
        > | null>)
      : Promise.resolve(null),
  ]);

  const productsBySlug = new Map(products.map((p) => [p.slug, p]));
  const feedsBySlug = new Map(feeds.map((f) => [f.slug, f]));

  const items: CartItem[] = [];
  const unavailable: string[] = [];

  for (const orderItem of orderItems) {
    const { productSlug, quantity } = orderItem;
    const product = productsBySlug.get(productSlug);
    const feed = feedsBySlug.get(productSlug);

    if (product?.inStock && isSellablePrice(product.price)) {
      items.push({
        productSlug,
        productName: product.name,
        pricePerUnit: product.price,
        quantity,
        image: product.images[0],
        unit: "шт",
        volumeMl: product.volumeMl,
      });
    } else if (feed?.inStock && isSellablePrice(feed.price)) {
      items.push({
        productSlug,
        productName: feed.name,
        pricePerUnit: feed.price,
        quantity,
        image: feed.images[0],
        unit: "шт",
        weightKg: feed.weightKg,
      });
    } else if (
      productSlug === MAKUKHA_SLUG &&
      makukha?.inStock &&
      isSellablePrice(makukha.pricePerKg)
    ) {
      items.push({
        productSlug,
        productName: makukha.name,
        pricePerUnit: makukha.pricePerKg,
        quantity,
        image: makukha.image,
        unit: "кг",
      });
    } else {
      unavailable.push(orderItem.productName);
    }
  }

  return { items, unavailable };
}

import { cache } from "react";
import { getFeedShortName, groupFeeds } from "@/lib/catalog/feedGroups";
import { connectToDatabase } from "@/lib/db/mongodb";
import { formatVolume } from "@/lib/product/formatVolume";
import { Category } from "@/models/Category";
import { Feed } from "@/models/Feed";
import { Product } from "@/models/Product";
import type { CatalogMenuGroup, CatalogMenuSection } from "@/types/catalogMenu";
import type { ICategory } from "@/types/category";
import type { IFeed } from "@/types/feed";
import type { IProduct } from "@/types/product";

type MenuCategory = Pick<ICategory, "_id" | "name" | "slug">;
type MenuProduct = Pick<IProduct, "slug" | "volumeMl" | "category" | "inStock">;
type MenuFeed = Pick<IFeed, "name" | "slug" | "weightKg" | "inStock">;

// Розділ уже називається «Соняшникова олія», тож у підпункті це слово зайве
function shortenCategoryName(name: string): string {
  const short = name.replace(/^соняшникова\s+/i, "");
  return short.charAt(0).toUpperCase() + short.slice(1);
}

function getOilGroups(
  categories: MenuCategory[],
  products: MenuProduct[],
): CatalogMenuGroup[] {
  return categories
    .map((category) => ({
      category,
      products: products.filter(
        (product) => String(product.category) === String(category._id),
      ),
    }))
    .filter((entry) => entry.products.length > 0)
    .map(({ category, products }) => ({
      href: `/catalog?category=${category.slug}`,
      label: shortenCategoryName(category.name),
      products: products
        .filter(({ inStock }) => inStock)
        .map(({ slug, volumeMl }) => ({
          href: `/product/${slug}`,
          label: formatVolume(volumeMl),
        })),
    }));
}

function getFeedMenuGroups(allFeeds: MenuFeed[]): CatalogMenuGroup[] {
  return groupFeeds(allFeeds).map(({ group, feeds }) => ({
    href: `/feed?for=${group.slug}`,
    label: group.label,
    products: feeds
      .filter(({ inStock }) => inStock)
      .map((feed) => ({
        href: `/feed/${feed.slug}`,
        label: getFeedShortName(feed, group),
      }))
      .sort((a, b) => a.label.localeCompare(b.label, "uk", { numeric: true })),
  }));
}

async function loadGroups(): Promise<{
  oil: CatalogMenuGroup[];
  feed: CatalogMenuGroup[];
}> {
  await connectToDatabase();

  const [categories, products, feeds] = await Promise.all([
    Category.find()
      .select("name slug")
      .sort({ order: 1 })
      .lean<MenuCategory[]>(),
    Product.find()
      .select("slug volumeMl category inStock")
      .sort({ volumeMl: 1 })
      .lean<MenuProduct[]>(),
    Feed.find().select("name slug weightKg inStock").lean<MenuFeed[]>(),
  ]);

  return {
    oil: [
      { href: "/catalog", label: "Вся олія", products: [] },
      ...getOilGroups(categories, products),
    ],
    feed: [
      { href: "/feed", label: "Весь комбікорм", products: [] },
      ...getFeedMenuGroups(feeds),
    ],
  };
}

/**
 * Меню каталогу. Групи без товарів не показуємо, а в самих групах —
 * лише те, що є в наявності. Меню потрібне і в шапці, і на сторінці,
 * тож cache робить один запит на двох
 */
export const getCatalogMenu = cache(async (): Promise<CatalogMenuSection[]> => {
  const { oil, feed } = await loadGroups().catch((error: unknown) => {
    // Шапка є на кожній сторінці: без бази лишаємо самі розділи
    console.error("Catalog menu error:", error);
    return { oil: [], feed: [] };
  });

  return [
    {
      href: "/catalog",
      label: "Соняшникова олія",
      icon: "🟡",
      groups: oil,
    },
    { href: "/makukha", label: "Макуха", icon: "🌻", groups: [] },
    { href: "/feed", label: "Комбікорм", icon: "🌾", groups: feed },
  ];
});

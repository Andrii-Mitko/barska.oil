import { cookies } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import type { SortOrder } from "mongoose";
import {
  CATALOG_VIEW_COOKIE,
  parseCatalogView,
} from "@/lib/catalog/catalogView";
import { connectToDatabase } from "@/lib/db/mongodb";
import { firstParam, type SearchParam } from "@/lib/http/firstParam";
import { Category } from "@/models/Category";
import { Product } from "@/models/Product";
import type { ICategory } from "@/types/category";
import type { IProduct } from "@/types/product";
import { getReviewStats } from "@/services/reviews";
import ProductCard from "@/components/product/ProductCard/ProductCard";
import CatalogLayout from "@/components/product/CatalogLayout/CatalogLayout";
import CatalogProducts from "./_components/CatalogProducts/CatalogProducts";
import styles from "./catalog.module.css";

const SORT_MAP: Record<string, Record<string, SortOrder>> = {
  "price-asc": { price: 1 },
  "price-desc": { price: -1 },
  new: { createdAt: -1 },
};

// екранує спецсимволи regexp, щоб пошук не падав на них
function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export const dynamic = "force-dynamic";

// На телефоні це перший ряд, на комп'ютері його половина
const ABOVE_FOLD_CARDS = 2;

interface CatalogPageProps {
  searchParams: Promise<{
    category?: SearchParam;
    sort?: SearchParam;
    q?: SearchParam;
    volume?: SearchParam;
  }>;
}

// Сортування, пошук і фільтр об'єму не створюють окремих сторінок для Google:
// canonical веде на категорію або на весь каталог
export async function generateMetadata({
  searchParams,
}: CatalogPageProps): Promise<Metadata> {
  const categorySlug = firstParam((await searchParams).category);

  if (categorySlug) {
    await connectToDatabase();

    const categories = (await Category.find()
      .select("name slug")
      .lean()) as unknown as Pick<ICategory, "name" | "slug">[];

    const category = categories.find((item) => item.slug === categorySlug);

    if (category) {
      return {
        title: `${category.name} — купити від виробника`,
        description: `${category.name} від Барської Олії, власне виробництво в м. Бар. Доставка Новою Поштою по Україні.`,
        alternates: {
          canonical: `/catalog?category=${category.slug}`,
        },
      };
    }
  }

  return {
    title: "Продукція",
    description:
      "Продукція Барської Олії — соняшникова олія, соняшникова макуха та комбікорм.",
    alternates: {
      canonical: "/catalog",
    },
  };
}

export default async function CatalogPage({ searchParams }: CatalogPageProps) {
  const rawParams = await searchParams;
  const categorySlug = firstParam(rawParams.category);
  const sort = firstParam(rawParams.sort);
  const q = firstParam(rawParams.q);
  const volume = firstParam(rawParams.volume);
  const view = parseCatalogView(
    (await cookies()).get(CATALOG_VIEW_COOKIE)?.value,
  );

  await connectToDatabase();

  const categories = (await Category.find()
    .sort({ order: 1 })
    .lean()) as unknown as ICategory[];

  const filter: Record<string, unknown> = {};

  const activeCategory = categories.find(
    (category) => category.slug === categorySlug,
  );

  if (activeCategory) {
    filter.category = activeCategory._id;
  }

  // доступні об'єми рахуємо ще без q/sort/volume — тільки для активної категорії
  const availableVolumes = (
    (await Product.distinct("volumeMl", filter)) as number[]
  ).sort((a, b) => a - b);

  const volumeMl = Number(volume);

  if (volume && Number.isFinite(volumeMl)) {
    filter.volumeMl = volumeMl;
  }

  if (q) {
    filter.name = { $regex: escapeRegExp(q), $options: "i" };
  }

  // hasOwn, бо «?sort=constructor» знайшов би вбудовану властивість об'єкта
  const sortOption =
    sort && Object.hasOwn(SORT_MAP, sort) ? SORT_MAP[sort] : SORT_MAP.new;

  const [products, { byProduct }] = await Promise.all([
    Product.find(filter).sort(sortOption).lean() as unknown as Promise<
      IProduct[]
    >,
    getReviewStats(),
  ]);

  const buildCategoryHref = (slug?: string): string => {
    const params = new URLSearchParams();

    if (slug) params.set("category", slug);
    if (sort) params.set("sort", sort);
    if (q) params.set("q", q);

    const query = params.toString();

    return query ? `/catalog?${query}` : "/catalog";
  };

  return (
    <main className={styles.catalog}>
      <div className={styles.container}>
        <CatalogLayout
          currentHref={
            activeCategory
              ? `/catalog?category=${activeCategory.slug}`
              : "/catalog"
          }
        >
          <header className={styles.header}>
            <p className={styles.eyebrow}>БАРСЬКА ОЛІЯ</p>

            <h1 className={styles.title}>Продукція</h1>

            <p className={styles.description}>
              Соняшникова олія власного виробництва та додаткова продукція.
            </p>
          </header>

          <section className={styles.oilCatalog}>
            <div className={styles.oilHeader}>
              <p className={styles.oilEyebrow}>ОСНОВНА ПРОДУКЦІЯ</p>

              <h2 className={styles.oilTitle}>Соняшникова олія</h2>
            </div>

            <nav
              className={styles.categories}
              aria-label="Категорії соняшникової олії"
            >
              <Link
                href={buildCategoryHref()}
                scroll={false}
                className={
                  !categorySlug ? styles.activeCategory : styles.category
                }
              >
                Всі
              </Link>

              {categories.map((category) => (
                <Link
                  key={category.slug}
                  href={buildCategoryHref(category.slug)}
                  scroll={false}
                  className={
                    categorySlug === category.slug
                      ? styles.activeCategory
                      : styles.category
                  }
                >
                  {category.name}
                </Link>
              ))}
            </nav>

            <Suspense fallback={null}>
              <CatalogProducts
                initialView={view}
                availableVolumes={availableVolumes}
                emptyText={
                  q
                    ? "За цим запитом нічого не знайдено."
                    : "Товарів у цій категорії поки немає."
                }
              >
                {products.map((product, index) => (
                  <ProductCard
                    key={product._id}
                    product={product}
                    view={view}
                    rating={byProduct[product.slug]}
                    isAboveFold={index < ABOVE_FOLD_CARDS}
                  />
                ))}
              </CatalogProducts>
            </Suspense>
          </section>

          <section className={styles.otherProducts}>
            <h2 className={styles.oilTitle}>Інша продукція</h2>

            <div className={styles.productTypes}>
              <Link href="/makukha" className={styles.productType}>
                <span className={styles.productTypeIcon}>🌻</span>

                <span>
                  <strong className={styles.productTypeTitle}>
                    Соняшникова макуха
                  </strong>

                  <span className={styles.productTypeDescription}>
                    Корм власного виробництва
                  </span>
                </span>
              </Link>

              <Link href="/feed" className={styles.productType}>
                <span className={styles.productTypeIcon}>🌾</span>

                <span>
                  <strong className={styles.productTypeTitle}>Комбікорм</strong>

                  <span className={styles.productTypeDescription}>
                    Кормові суміші для тварин та птиці
                  </span>
                </span>
              </Link>
            </div>
          </section>
        </CatalogLayout>
      </div>
    </main>
  );
}

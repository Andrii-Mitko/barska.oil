import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { connectToDatabase } from "@/lib/db/mongodb";
import { Makukha } from "@/models/Makukha";
import type { CartProduct } from "@/types/cart";
import type { IMakukha } from "@/types/makukha";
import CatalogLayout from "@/components/product/CatalogLayout/CatalogLayout";
import AddToCart from "@/components/product/AddToCart/AddToCart";
import MobileCartBar from "@/components/product/MobileCartBar/MobileCartBar";
import ReviewsSection from "@/components/reviews/ReviewsSection/ReviewsSection";
import ProductDetails from "@/components/product/ProductDetails/ProductDetails";

import styles from "./makukha.module.css";

export const metadata: Metadata = {
  title: "Соняшникова макуха",
  description:
    "Соняшникова макуха власного виробництва з м. Бар, Вінницька область. Корм для сільськогосподарських тварин та птиці від виробника.",
  alternates: {
    canonical: "/makukha",
  },
};

export default async function MakukhaPage() {
  await connectToDatabase();

  const makukha =
    (await Makukha.findOne().lean()) as unknown as IMakukha | null;

  if (!makukha) {
    notFound();
  }

  const cartProduct: CartProduct = {
    productSlug: "makukha",
    productName: makukha.name,
    pricePerUnit: makukha.pricePerKg,
    image: makukha.image,
    unit: "кг",
  };

  return (
    <main className={styles.page}>
      <div className={`container ${styles.inner}`}>
        <CatalogLayout currentHref="/makukha">
          <p className={styles.eyebrow}>Власне виробництво</p>

          <div className={styles.content}>
            <div>
              {makukha.image ? (
                <div className={styles.imageWrapper}>
                  <Image
                    src={makukha.image}
                    alt={makukha.name}
                    width={600}
                    height={600}
                    className={styles.image}
                    priority
                  />
                </div>
              ) : (
                <div className={styles.noImage}>Фото товару відсутнє</div>
              )}
            </div>

            <div className={styles.info}>
              <h1 className={styles.title}>{makukha.name}</h1>

              <p
                className={`${styles.availability} ${
                  makukha.inStock ? styles.available : styles.unavailable
                }`}
              >
                {makukha.inStock ? "В наявності" : "Немає в наявності"}
              </p>

              <AddToCart product={cartProduct} inStock={makukha.inStock} />

              {makukha.description && (
                <p className={styles.description}>{makukha.description}</p>
              )}
            </div>
          </div>

          <ProductDetails />

          <ReviewsSection productSlug={cartProduct.productSlug} />
        </CatalogLayout>
      </div>

      <MobileCartBar product={cartProduct} inStock={makukha.inStock} />
    </main>
  );
}

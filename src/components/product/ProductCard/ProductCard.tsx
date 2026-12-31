import Image from "next/image";
import Link from "next/link";

import AddToCartButton from "@/components/product/AddToCartButton/AddToCartButton";
import RatingBadge from "@/components/reviews/RatingBadge/RatingBadge";
import type { CatalogView } from "@/lib/catalog/catalogView";
import type { IProduct } from "@/types/product";
import type { RatingSummary } from "@/types/review";
import { isNewYearSeason } from "@/lib/season";

import styles from "./ProductCard.module.css";

const IMAGE_SIZES: Record<CatalogView, string> = {
  grid: "(max-width: 599px) 50vw, (max-width: 899px) 33vw, 25vw",
  large: "(max-width: 599px) 100vw, (max-width: 899px) 50vw, 33vw",
  list: "(max-width: 899px) 112px, 168px",
};

interface ProductCardProps {
  product: IProduct;
  view: CatalogView;
  rating?: RatingSummary;
  // Для перших карток: їхні фото видно одразу
  isAboveFold?: boolean;
}

function formatVolume(volumeMl: number): string {
  const liters = volumeMl / 1000;
  return `${liters % 1 === 0 ? liters : liters.toFixed(1)} Л`;
}

export default function ProductCard({
  product,
  view,
  rating,
  isAboveFold = false,
}: ProductCardProps) {
  const image = product.images[0];

  return (
    <article className={styles.card}>
      <div className={styles.imageWrapper}>
        <span className={styles.volumeSeal}>
          {formatVolume(product.volumeMl)}
        </span>

        {/* Позначка лише для товарів у наявності */}
        {isNewYearSeason() && product.inStock && (
          <span className={styles.festiveTag}>🎄 До свят</span>
        )}

        {image ? (
          <Image
            src={image}
            alt={product.name}
            fill
            sizes={IMAGE_SIZES[view]}
            loading={isAboveFold ? "eager" : "lazy"}
            className={styles.image}
          />
        ) : (
          <div className={styles.imagePlaceholder}>Немає зображення</div>
        )}

        {!product.inStock && (
          <div className={styles.outOfStockOverlay}>
            <span className={styles.outOfStockLabel}>Тимчасово немає</span>
          </div>
        )}
      </div>

      <div className={styles.info}>
        <h3 className={styles.name}>
          <Link href={`/product/${product.slug}`} className={styles.link}>
            {product.name}
          </Link>
        </h3>

        <RatingBadge rating={rating} />

        <div className={styles.footer}>
          <span className={styles.price}>{product.price} ₴</span>
          <span className={styles.priceCaption}>за пляшку</span>
        </div>

        {product.inStock && (
          <div className={styles.action}>
            <AddToCartButton
              product={{
                productSlug: product.slug,
                productName: product.name,
                pricePerUnit: product.price,
                image,
                volumeMl: product.volumeMl,
              }}
            />
          </div>
        )}
      </div>
    </article>
  );
}

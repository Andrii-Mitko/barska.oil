import Link from "next/link";
import type { Characteristic } from "@/lib/product/oilCharacteristics";
import { DELIVERY_PAGE } from "@/lib/shop/legalPages";
import { DELIVERY_TERMS, DISPATCH_TERM, PAYMENT_TERMS } from "@/lib/shop/terms";
import styles from "./ProductDetails.module.css";

interface ProductDetailsProps {
  characteristics?: Characteristic[];
}

export default function ProductDetails({
  characteristics = [],
}: ProductDetailsProps) {
  return (
    <div className={styles.details}>
      {characteristics.length > 0 && (
        <section>
          <h2 className={styles.title}>Характеристики</h2>
          <dl className={styles.list}>
            {characteristics.map(({ title, value }) => (
              <div key={title} className={styles.row}>
                <dt className={styles.term}>{title}</dt>
                <dd className={styles.value}>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section>
        <h2 className={styles.title}>Доставка та оплата</h2>
        <dl className={styles.list}>
          <div className={styles.row}>
            <dt className={styles.term}>Доставка</dt>
            <dd className={styles.value}>{DELIVERY_TERMS}</dd>
          </div>
          <div className={styles.row}>
            <dt className={styles.term}>Відправлення</dt>
            <dd className={styles.value}>{DISPATCH_TERM}</dd>
          </div>
          <div className={styles.row}>
            <dt className={styles.term}>Оплата</dt>
            <dd className={styles.value}>{PAYMENT_TERMS}</dd>
          </div>
        </dl>
        <Link href={DELIVERY_PAGE.href} className={styles.link}>
          {DELIVERY_PAGE.label}
        </Link>
      </section>
    </div>
  );
}

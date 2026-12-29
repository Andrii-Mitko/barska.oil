import Link from "next/link";
import Image from "next/image";
import { SHOP_EMAIL, SHOP_PHONE } from "@/lib/shop/contacts";
import { LEGAL_PAGES } from "@/lib/shop/legalPages";
import { PICKUP_POINT } from "@/lib/shop/pickup";
import { REVIEWS_PAGE } from "@/lib/shop/reviewsPage";
import styles from "./Footer.module.css";

export default function Footer() {
  return (
    <footer id="contacts" className={styles.footer}>
      <div className={`container ${styles.grid}`}>
        <div>
          <Link href="/" className={styles.logo}>
            <Image
              src="/logo.png"
              alt="Барська Олія"
              width={677}
              height={369}
              priority
              className={styles.logoImage}
            />
          </Link>
          <p className={styles.description}>м. Бар, Вінницька обл.</p>
        </div>

        <div>
          <h4 className={styles.subtitle}>Контакти</h4>
          <ul className={styles.list}>
            <li>
              <a href={`tel:${SHOP_PHONE}`}>+380 (67) 740-71-35</a>
            </li>
            <li>
              <a href={`mailto:${SHOP_EMAIL}`}>{SHOP_EMAIL}</a>
            </li>
            <li>
              <a
                href={PICKUP_POINT.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                вул. Бони Сфорци 8, Бар, Україна
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h4 className={styles.subtitle}>Графік роботи</h4>
          <ul className={styles.list}>
            <li>{PICKUP_POINT.hours}</li>
            <li>Без вихідних та перерв</li>
          </ul>

          <h4 className={`${styles.subtitle} ${styles.listSecond}`}>
            Доставка та оплата
          </h4>
          <ul className={styles.list}>
            <li>Нова Пошта або самовивіз</li>
            <li>Післяплата або на рахунок</li>
          </ul>
        </div>

        <div>
          <h4 className={styles.subtitle}>Покупцям</h4>
          <ul className={styles.list}>
            {[REVIEWS_PAGE, ...LEGAL_PAGES].map(({ href, label }) => (
              <li key={href}>
                <Link href={href}>{label}</Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className={styles.bottom}>
        © {new Date().getFullYear()} Барська Олія. Усі права захищено.
      </div>
    </footer>
  );
}

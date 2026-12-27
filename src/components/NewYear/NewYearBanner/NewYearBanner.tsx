import Link from "next/link";
import NewYearCountdownText from "@/components/NewYear/NewYearCountdownText/NewYearCountdownText";
import styles from "./NewYearBanner.module.css";

export default function NewYearBanner() {
  return (
    <aside className={styles.banner}>
      <p className={styles.text}>
        🎄 <NewYearCountdownText fallback="З Новим роком та Різдвом!" /> Свіжа
        олія до святкового столу
      </p>
      <Link href="/catalog" className={styles.link}>
        До каталогу
      </Link>
    </aside>
  );
}

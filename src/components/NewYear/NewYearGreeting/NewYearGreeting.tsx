import Link from "next/link";
import NewYearCountdown from "@/components/NewYear/NewYearCountdown/NewYearCountdown";
import styles from "./NewYearGreeting.module.css";

export default function NewYearGreeting() {
  return (
    <section className={styles.greeting}>
      <div className={`container ${styles.wrap}`}>
        <div className={styles.frame}>
          <span className={styles.eyebrow}>Барська Олія вітає</span>
          <h2 className={styles.title}>З Новим роком!</h2>

          <div className={styles.divider} aria-hidden="true">
            ◆
          </div>

          <NewYearCountdown />

          <p className={styles.text}>
            Бажаємо тепла, затишку та смачного святкового столу. Дякуємо, що
            обираєте натуральну олію з Бару.
          </p>

          <Link href="/catalog" className={styles.link}>
            Обрати олію до свята
          </Link>
        </div>
      </div>
    </section>
  );
}

import Image from "next/image";

import poster from "../../../../public/images/newyear/raf1-HY.webp";
import styles from "./NewYearPoster.module.css";

export default function NewYearPoster() {
  return (
    <section className={styles.poster}>
      <div className={`container ${styles.wrap}`}>
        <div className={styles.frame}>
          <Image
            src={poster}
            alt="Новорічна соняшникова олія «Барська олія»: три пляшки на святковому столі серед ялинових гілок та золотих куль"
            sizes="(min-width: 1000px) 960px, 100vw"
            placeholder="blur"
            className={styles.image}
          />
        </div>
      </div>
    </section>
  );
}

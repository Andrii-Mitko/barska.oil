"use client";

import { useEffect } from "react";
import Link from "next/link";
import { reportClientError } from "@/lib/monitoring/reportClientError";
import styles from "./ErrorMessage.module.css";

interface ErrorMessageProps {
  error: unknown;
  retry: () => void;
}

export default function ErrorMessage({ error, retry }: ErrorMessageProps) {
  useEffect(() => {
    void reportClientError(error);
  }, [error]);

  return (
    <section className={styles.wrapper}>
      <h1 className={styles.title}>Щось пішло не так</h1>
      <p className={styles.text}>
        Спробуйте ще раз за хвилину. Якщо не допоможе, замовте телефоном:{" "}
        <a href="tel:+380677407135" className={styles.phone}>
          +380 67 740 71 35
        </a>
      </p>
      <div className={styles.actions}>
        <button type="button" className={styles.retry} onClick={retry}>
          Спробувати ще раз
        </button>
        <Link href="/" className={styles.home}>
          На головну
        </Link>
      </div>
    </section>
  );
}

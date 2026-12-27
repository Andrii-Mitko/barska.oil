"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LEGAL_PAGES } from "@/lib/shop/legalPages";
import styles from "./LegalNav.module.css";

export default function LegalNav() {
  const pathname = usePathname();

  return (
    <nav className={styles.nav} aria-label="Інформація для покупців">
      {LEGAL_PAGES.map(({ href, label }) => {
        const isActive = pathname === href;

        return (
          <Link
            key={href}
            href={href}
            className={
              isActive ? `${styles.link} ${styles.active}` : styles.link
            }
            aria-current={isActive ? "page" : undefined}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

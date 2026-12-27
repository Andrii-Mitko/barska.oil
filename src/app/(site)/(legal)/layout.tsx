import LegalNav from "./_components/LegalNav/LegalNav";
import { LEGAL_UPDATED_AT } from "@/lib/shop/legalPages";
import styles from "./legal.module.css";

export default function LegalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={styles.page}>
      <div className="container">
        <LegalNav />
        <article className={styles.article}>
          {children}
          <p className={styles.updated}>Редакція від {LEGAL_UPDATED_AT}.</p>
        </article>
      </div>
    </div>
  );
}

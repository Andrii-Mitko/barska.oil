import type { ReactNode } from "react";
import CatalogMenu from "@/components/product/CatalogMenu/CatalogMenu";
import { getCatalogMenu } from "@/services/catalogMenu";
import styles from "./CatalogLayout.module.css";

interface CatalogLayoutProps {
  currentHref: string;
  children: ReactNode;
}

/** Меню каталогу зліва (лише на комп'ютері) і вміст розділу справа */
export default async function CatalogLayout({
  currentHref,
  children,
}: CatalogLayoutProps) {
  return (
    <div className={styles.layout}>
      <div className={styles.menu}>
        <CatalogMenu
          sections={await getCatalogMenu()}
          currentHref={currentHref}
        />
      </div>

      <div>{children}</div>
    </div>
  );
}

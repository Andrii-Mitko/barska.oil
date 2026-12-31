"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import CatalogControls from "@/components/product/CatalogControls/CatalogControls";
import { saveCatalogView, type CatalogView } from "@/lib/catalog/catalogView";
import ViewSwitcher from "../ViewSwitcher/ViewSwitcher";
import styles from "./CatalogProducts.module.css";

interface CatalogProductsProps {
  initialView: CatalogView;
  availableVolumes: number[];
  emptyText: string;
  // Картки товарів, намальовані на сервері
  children: ReactNode[];
}

export default function CatalogProducts({
  initialView,
  availableVolumes,
  emptyText,
  children,
}: CatalogProductsProps) {
  const router = useRouter();
  const [view, setView] = useState(initialView);

  const changeView = (next: CatalogView) => {
    setView(next);
    saveCatalogView(next);
    // Вигляд уже змінився, а сервер віддасть фото потрібного розміру
    router.refresh();
  };

  return (
    <>
      <CatalogControls availableVolumes={availableVolumes}>
        <ViewSwitcher value={view} onChange={changeView} />
      </CatalogControls>

      {children.length > 0 ? (
        <div className={styles.products} data-view={view}>
          {children}
        </div>
      ) : (
        <p className={styles.empty}>{emptyText}</p>
      )}
    </>
  );
}

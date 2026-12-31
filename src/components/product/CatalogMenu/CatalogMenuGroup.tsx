"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";
import type { CatalogMenuGroup as Group } from "@/types/catalogMenu";
import styles from "./CatalogMenu.module.css";

interface CatalogMenuGroupProps {
  group: Group;
  isCurrent: boolean;
}

/** Назва відкриває розділ справа, стрілка лише показує товари під нею */
export default function CatalogMenuGroup({
  group: { href, label, products },
  isCurrent,
}: CatalogMenuGroupProps) {
  const [isOpen, setIsOpen] = useState(isCurrent);
  const listId = useId();

  return (
    <li>
      <div className={styles.row}>
        <Link
          href={href}
          className={styles.item}
          aria-current={isCurrent ? "page" : undefined}
          onClick={() => setIsOpen(true)}
        >
          {label}
        </Link>

        {products.length > 0 && (
          <button
            type="button"
            className={styles.toggle}
            aria-label={`Товари: ${label}`}
            aria-expanded={isOpen}
            aria-controls={listId}
            onClick={() => setIsOpen((open) => !open)}
          >
            <ChevronDown size={18} aria-hidden="true" />
          </button>
        )}
      </div>

      {products.length > 0 && (
        <ul id={listId} className={styles.products} hidden={!isOpen}>
          {products.map((product) => (
            <li key={product.href}>
              <Link href={product.href} className={styles.product}>
                {product.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

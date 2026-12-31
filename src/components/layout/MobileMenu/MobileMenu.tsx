"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useRef, useState, type MouseEvent } from "react";
import CatalogMenu from "@/components/product/CatalogMenu/CatalogMenu";
import { getCatalogHref } from "@/lib/catalog/catalogHref";
import type { CatalogMenuSection } from "@/types/catalogMenu";
import styles from "./MobileMenu.module.css";

const SITE_LINKS = [
  { href: "/", label: "Головна" },
  { href: "/#about", label: "Про нас" },
  { href: "/#contacts", label: "Контакти" },
  { href: "/account", label: "Особистий кабінет" },
];

interface MobileMenuProps {
  catalogMenu: CatalogMenuSection[];
}

/** Бургер і меню, що виїжджає зліва: каталог, а під ним сторінки сайту */
export default function MobileMenu({ catalogMenu }: MobileMenuProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [currentHref, setCurrentHref] = useState("");

  const open = () => {
    const { pathname, search } = window.location;
    setCurrentHref(getCatalogHref(pathname, search));
    dialogRef.current?.showModal();
  };

  const close = () => dialogRef.current?.close();

  // Клік по затемненню поза меню або по будь-якому посиланню в ньому
  const handleClick = ({ target, currentTarget }: MouseEvent<HTMLElement>) => {
    const isLink = target instanceof Element && target.closest("a");
    if (target === currentTarget || isLink) close();
  };

  return (
    <>
      <button
        type="button"
        className={styles.burger}
        aria-label="Відкрити меню"
        aria-haspopup="dialog"
        onClick={open}
      >
        <Menu size={26} aria-hidden="true" />
      </button>

      <dialog
        ref={dialogRef}
        className={styles.drawer}
        aria-label="Меню"
        onClick={handleClick}
      >
        <div className={styles.content}>
          <div className={styles.top}>
            <p className={styles.title}>Меню</p>

            <button
              type="button"
              className={styles.close}
              aria-label="Закрити меню"
              onClick={close}
            >
              <X size={26} aria-hidden="true" />
            </button>
          </div>

          <CatalogMenu sections={catalogMenu} currentHref={currentHref} />

          <nav className={styles.siteLinks} aria-label="Сторінки сайту">
            {SITE_LINKS.map(({ href, label }) => (
              <Link key={href} href={href} className={styles.siteLink}>
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </dialog>
    </>
  );
}

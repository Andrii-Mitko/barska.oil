import { ChevronDown } from "lucide-react";
import Link from "next/link";
import type {
  CatalogMenuGroup as Group,
  CatalogMenuSection,
} from "@/types/catalogMenu";
import CatalogMenuGroup from "./CatalogMenuGroup";
import styles from "./CatalogMenu.module.css";

interface CatalogMenuProps {
  sections: CatalogMenuSection[];
  // Адреса відкритої сторінки, наприклад «/feed?for=broilers»
  currentHref: string;
}

function hasProduct({ products }: Group, href: string): boolean {
  return products.some((product) => product.href === href);
}

export default function CatalogMenu({
  sections,
  currentHref,
}: CatalogMenuProps) {
  return (
    <nav className={styles.menu} aria-label="Каталог">
      {sections.map(({ href, label, icon, groups }) => {
        const title = (
          <>
            <span className={styles.icon} aria-hidden="true">
              {icon}
            </span>
            {label}
          </>
        );

        if (groups.length === 0) {
          return (
            <Link
              key={href}
              href={href}
              className={styles.section}
              aria-current={href === currentHref ? "page" : undefined}
            >
              {title}
            </Link>
          );
        }

        return (
          <details
            key={href}
            className={styles.group}
            open={
              currentHref.startsWith(href) ||
              groups.some((group) => hasProduct(group, currentHref))
            }
          >
            <summary className={styles.section}>
              {title}
              <ChevronDown
                size={20}
                className={styles.chevron}
                aria-hidden="true"
              />
            </summary>

            <ul className={styles.groups}>
              {groups.map((group) => {
                const isActive =
                  group.href === currentHref || hasProduct(group, currentHref);

                return (
                  <CatalogMenuGroup
                    // Інший розділ — група знову відкрита або закрита сама
                    key={`${group.href} ${isActive}`}
                    group={group}
                    currentHref={currentHref}
                    isInitiallyOpen={isActive}
                  />
                );
              })}
            </ul>
          </details>
        );
      })}
    </nav>
  );
}

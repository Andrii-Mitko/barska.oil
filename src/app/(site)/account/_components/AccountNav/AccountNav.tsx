import Link from "next/link";
import styles from "../../account.module.css";

const LINKS = [
  { href: "/account", label: "Мої дані" },
  { href: "/account/orders", label: "Мої замовлення" },
] as const;

interface AccountNavProps {
  active: (typeof LINKS)[number]["href"];
}

export default function AccountNav({ active }: AccountNavProps) {
  return (
    <nav className={styles.nav} aria-label="Особистий кабінет">
      {LINKS.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={
            link.href === active
              ? `${styles.navLink} ${styles.navLinkActive}`
              : styles.navLink
          }
          aria-current={link.href === active ? "page" : undefined}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}

"use client";

import Link from "next/link";
import { UserRound } from "lucide-react";
import { authClient } from "@/lib/auth/authClient";
import styles from "./AccountLink.module.css";

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

interface AccountLinkProps {
  className?: string;
  onClick?: () => void;
}

// Гість бачить іконку, покупець після входу — ініціали та ім'я
export default function AccountLink({ className, onClick }: AccountLinkProps) {
  const { data: session } = authClient.useSession();
  const name = session?.user.name.trim() ?? "";
  const label = name ? `Особистий кабінет: ${name}` : "Особистий кабінет";
  const linkClass = className ? `${styles.link} ${className}` : styles.link;

  return (
    <Link
      href="/account"
      className={session ? `${linkClass} ${styles.signedIn}` : linkClass}
      onClick={onClick}
      aria-label={label}
      title={label}
    >
      {name ? (
        <>
          <span className={styles.avatar} aria-hidden="true">
            {getInitials(name)}
          </span>
          <span className={styles.name} aria-hidden="true">
            {name}
          </span>
        </>
      ) : (
        <UserRound size={22} aria-hidden="true" />
      )}
    </Link>
  );
}

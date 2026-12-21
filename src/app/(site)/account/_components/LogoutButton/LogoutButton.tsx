"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { authClient } from "@/lib/auth/authClient";
import styles from "./LogoutButton.module.css";

export default function LogoutButton() {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  const [failed, setFailed] = useState(false);

  const handleClick = async () => {
    setIsPending(true);
    setFailed(false);

    const { error } = await authClient.signOut();

    if (error) {
      setIsPending(false);
      setFailed(true);
      return;
    }

    router.replace("/");
    router.refresh();
  };

  return (
    <div className={styles.wrapper}>
      <button
        type="button"
        className={styles.button}
        onClick={handleClick}
        disabled={isPending}
      >
        <LogOut size={18} aria-hidden="true" />
        {isPending ? "Виходимо..." : "Вийти з кабінету"}
      </button>
      {failed && (
        <p className={styles.error} role="alert">
          Не вдалося вийти. Спробуйте ще раз.
        </p>
      )}
    </div>
  );
}

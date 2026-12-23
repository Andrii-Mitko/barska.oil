"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAdminRequest } from "@/hooks/useAdminRequest";
import styles from "./DeleteProductButton.module.css";

interface DeleteProductButtonProps {
  productId: string;
  productName: string;
}

export default function DeleteProductButton({
  productId,
  productName,
}: DeleteProductButtonProps) {
  const router = useRouter();
  const request = useAdminRequest();
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    const confirmed = window.confirm(
      `Видалити товар "${productName}"? Це незворотньо.`,
    );
    if (!confirmed) return;

    setIsDeleting(true);
    setError(null);

    const result = await request(`/api/admin/products/${productId}`, {
      method: "DELETE",
    });

    if (!result.ok) {
      setError(result.message);
      setIsDeleting(false);
      return;
    }

    router.refresh();
  };

  return (
    <span className={styles.wrapper}>
      <button
        type="button"
        className={styles.deleteButton}
        onClick={handleDelete}
        disabled={isDeleting}
      >
        {isDeleting ? "Видалення..." : "Видалити"}
      </button>
      {error && (
        <span className={styles.error} role="alert">
          {error}
        </span>
      )}
    </span>
  );
}

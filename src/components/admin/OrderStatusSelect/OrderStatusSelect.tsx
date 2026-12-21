"use client";

import type { ChangeEvent } from "react";
import { useOrderUpdate } from "@/hooks/useOrderUpdate";
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  isOrderStatus,
} from "@/lib/orders/orderStatus";
import type { OrderStatus } from "@/types/order";
import styles from "./OrderStatusSelect.module.css";

interface OrderStatusSelectProps {
  orderId: string;
  currentStatus: OrderStatus;
}

export default function OrderStatusSelect({
  orderId,
  currentStatus,
}: OrderStatusSelectProps) {
  const { update, isSaving, error } = useOrderUpdate(orderId);

  const handleChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const status = event.target.value;
    if (isOrderStatus(status)) void update({ status });
  };

  return (
    <div className={styles.wrapper}>
      <select
        className={`${styles.statusSelect} ${styles[currentStatus]}`}
        value={currentStatus}
        onChange={handleChange}
        disabled={isSaving}
        aria-label="Статус замовлення"
      >
        {ORDER_STATUSES.map((status) => (
          <option key={status} value={status}>
            {ORDER_STATUS_LABELS[status]}
          </option>
        ))}
      </select>

      {error && (
        <span className={styles.error} role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

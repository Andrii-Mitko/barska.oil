"use client";

import type { ChangeEvent } from "react";
import { useOrderUpdate } from "@/hooks/useOrderUpdate";
import {
  ORDER_STATUSES,
  getOrderStatusLabel,
  isOrderStatus,
} from "@/lib/orders/orderStatus";
import type { DeliveryMethod, OrderStatus } from "@/types/order";
import styles from "./OrderStatusSelect.module.css";

interface OrderStatusSelectProps {
  orderId: string;
  currentStatus: OrderStatus;
  deliveryMethod?: DeliveryMethod;
}

export default function OrderStatusSelect({
  orderId,
  currentStatus,
  deliveryMethod,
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
            {getOrderStatusLabel(status, deliveryMethod)}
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

import { formatKyivDateTime } from "@/lib/date/formatKyivDateTime";
import {
  TTN_NOT_FOUND_CODE,
  getTrackingTone,
} from "@/lib/orders/trackingStatus";
import type { OrderTracking, OrderTrackingEvent } from "@/types/order";
import styles from "./OrderTrackingInfo.module.css";

interface OrderTrackingInfoProps {
  tracking: OrderTracking;
  history: OrderTrackingEvent[];
  // Покупцю не радимо «перевірити номер» — ТТН вводить магазин
  audience?: "admin" | "customer";
}

const NOT_FOUND_HINTS = {
  admin: "Якщо ТТН щойно створена, зачекайте трохи. Інакше перевірте номер.",
  customer: "Посилку щойно передали в Нову Пошту — статус з'явиться згодом.",
};

export default function OrderTrackingInfo({
  tracking,
  history,
  audience = "admin",
}: OrderTrackingInfoProps) {
  const tone = getTrackingTone(tracking.statusCode);

  return (
    <div className={styles.tracking}>
      <p className={`${styles.status} ${styles[tone]}`}>
        <span className={styles.prefix}>Нова Пошта:</span> {tracking.status}
      </p>

      {tracking.statusCode === TTN_NOT_FOUND_CODE && (
        <p className={styles.hint}>{NOT_FOUND_HINTS[audience]}</p>
      )}

      {tracking.scheduledDeliveryDate && tone === "progress" && (
        <p className={styles.meta}>
          Орієнтовна доставка: {tracking.scheduledDeliveryDate}
        </p>
      )}

      <p className={styles.meta}>
        Перевірено {formatKyivDateTime(tracking.checkedAt, "short")}
      </p>

      {history.length > 1 && (
        <details className={styles.history}>
          <summary className={styles.summary}>
            Рух посилки ({history.length})
          </summary>
          <ol className={styles.events}>
            {history.map((event) => (
              <li key={`${event.statusCode}-${String(event.at)}`}>
                <span className={styles.eventTime}>
                  {formatKyivDateTime(event.at, "short")}
                </span>{" "}
                {event.status}
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}

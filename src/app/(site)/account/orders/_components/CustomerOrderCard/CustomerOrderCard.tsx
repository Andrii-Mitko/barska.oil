import OrderTrackingInfo from "@/components/orders/OrderTrackingInfo/OrderTrackingInfo";
import { formatKyivDateTime } from "@/lib/date/formatKyivDateTime";
import { CUSTOMER_ORDER_STATUS_LABELS } from "@/lib/orders/orderStatus";
import { getTrackingUrl } from "@/lib/orders/trackingUrl";
import type { CustomerOrderView } from "@/services/customerOrders";
import RepeatOrderButton from "../RepeatOrderButton/RepeatOrderButton";
import styles from "./CustomerOrderCard.module.css";

interface CustomerOrderCardProps {
  order: CustomerOrderView;
}

export default function CustomerOrderCard({ order }: CustomerOrderCardProps) {
  const title = order.orderNumber
    ? `Замовлення №${order.orderNumber}`
    : "Замовлення";

  return (
    <article className={styles.card}>
      <header className={styles.header}>
        <div>
          <h2 className={styles.title}>{title}</h2>
          <p className={styles.date}>
            {formatKyivDateTime(order.createdAt, "full")}
          </p>
        </div>
        <span className={`${styles.status} ${styles[order.status]}`}>
          {CUSTOMER_ORDER_STATUS_LABELS[order.status]}
        </span>
      </header>

      <ul className={styles.items}>
        {order.items.map((item) => (
          <li key={item.productSlug} className={styles.item}>
            <span>
              {item.productName}{" "}
              <span className={styles.quantity}>
                × {item.quantity} {item.unit ?? "шт"}
              </span>
            </span>
            <span className={styles.itemSum}>
              {item.pricePerUnit * item.quantity} ₴
            </span>
          </li>
        ))}
      </ul>

      <p className={styles.total}>Разом: {order.totalSum} ₴</p>

      <p className={styles.delivery}>{order.deliveryAddress}</p>

      {order.ttn && (
        <div className={styles.parcel}>
          <p className={styles.ttn}>
            ТТН{" "}
            <a
              className={styles.ttnLink}
              href={getTrackingUrl(order.ttn)}
              target="_blank"
              rel="noopener noreferrer"
            >
              {order.ttn}
            </a>
          </p>
          {order.tracking && (
            <OrderTrackingInfo
              tracking={order.tracking}
              history={order.trackingHistory}
              audience="customer"
            />
          )}
        </div>
      )}

      <footer className={styles.footer}>
        <RepeatOrderButton orderId={order.id} />
      </footer>
    </article>
  );
}

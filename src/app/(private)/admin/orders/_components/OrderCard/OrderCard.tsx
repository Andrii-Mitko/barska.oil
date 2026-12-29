import OrderStatusSelect from "@/components/admin/OrderStatusSelect/OrderStatusSelect";
import { formatKyivDateTime } from "@/lib/date/formatKyivDateTime";
import { getOrderStatusLabel } from "@/lib/orders/orderStatus";
import { formatPhone } from "@/lib/phone/formatPhone";
import { formatPayment } from "@/lib/shop/payment";
import type { CustomerNotificationType, IOrder } from "@/types/order";
import OrderTtnField from "../OrderTtnField/OrderTtnField";
import OrderCommentField from "../OrderCommentField/OrderCommentField";
import OrderTrackingInfo from "@/components/orders/OrderTrackingInfo/OrderTrackingInfo";
import styles from "./OrderCard.module.css";

const NOTIFICATION_LABELS: Record<CustomerNotificationType, string> = {
  received: "прийняття",
  confirmed: "підтвердження",
  shipped: "відправлення",
  ttn: "ТТН",
  arrived: "прибуття",
  delivered: "отримання",
  cancelled: "скасування",
};

function getNotificationLabel(
  type: CustomerNotificationType,
  isPickup: boolean,
): string {
  return type === "shipped" && isPickup
    ? "готове до видачі"
    : NOTIFICATION_LABELS[type];
}

interface OrderCardProps {
  order: IOrder;
}

export default function OrderCard({ order }: OrderCardProps) {
  const orderId = String(order._id);
  const history = order.statusHistory ?? [];
  const notifications = order.notifications ?? [];
  const isPickup = order.deliveryMethod === "pickup";
  const payment = formatPayment(order);

  return (
    <article className={styles.card}>
      <header className={styles.header}>
        <h2 className={styles.title}>
          {order.orderNumber ? `№${order.orderNumber}` : "Без номера"}
          <span className={styles.customerName}>{order.customerName}</span>
        </h2>
        <time
          className={styles.date}
          dateTime={new Date(order.createdAt).toISOString()}
        >
          {formatKyivDateTime(order.createdAt)}
        </time>
      </header>

      {order.adminNotifyPending && (
        <p className={styles.notifyWarning}>
          ⚠ Telegram не надіслано. Повторюємо щогодини протягом 3 днів
        </p>
      )}

      <dl className={styles.meta}>
        <div className={styles.metaRow}>
          <dt className={styles.metaLabel}>Телефон</dt>
          <dd>
            <a className={styles.phone} href={`tel:${order.phone}`}>
              {formatPhone(order.phone)}
            </a>
          </dd>
        </div>
        <div className={styles.metaRow}>
          <dt className={styles.metaLabel}>Доставка</dt>
          <dd>
            {order.delivery ? (
              <>
                Нова Пошта, {order.delivery.cityName}
                <br />
                <strong>{order.delivery.warehouseName}</strong>
              </>
            ) : (
              order.deliveryAddress
            )}
          </dd>
        </div>
        {payment && (
          <div className={styles.metaRow}>
            <dt className={styles.metaLabel}>Оплата</dt>
            <dd>
              <strong>{payment}</strong>
            </dd>
          </div>
        )}
        {order.customerComment && (
          <div className={styles.metaRow}>
            <dt className={styles.metaLabel}>Коментар</dt>
            <dd className={styles.customerComment}>{order.customerComment}</dd>
          </div>
        )}
      </dl>

      <ul className={styles.items}>
        {(order.items ?? []).map((item) => {
          const unit = item.unit ?? "шт";
          const weight =
            unit === "шт" && item.weightKg ? ` (${item.weightKg} кг)` : "";

          return (
            <li key={item.productSlug} className={styles.itemRow}>
              <span>
                {item.productName} — {item.quantity} {unit}
                {weight}
              </span>
              <span>{item.pricePerUnit * item.quantity} ₴</span>
            </li>
          );
        })}
      </ul>

      <p className={styles.total}>Разом: {order.totalSum} ₴</p>

      <div className={styles.controls}>
        <OrderStatusSelect
          orderId={orderId}
          currentStatus={order.status}
          deliveryMethod={order.deliveryMethod}
        />
        {!isPickup && (
          <OrderTtnField
            orderId={orderId}
            ttn={order.ttn ?? null}
            status={order.status}
          />
        )}
      </div>

      {order.ttn && order.tracking && (
        <OrderTrackingInfo
          tracking={order.tracking}
          history={order.trackingHistory ?? []}
        />
      )}

      <OrderCommentField
        orderId={orderId}
        comment={order.managerComment ?? null}
      />

      {history.length > 0 && (
        <p className={styles.history}>
          {history
            .map(
              (change) =>
                `${getOrderStatusLabel(change.status, order.deliveryMethod)} ${formatKyivDateTime(change.changedAt, "short")}`,
            )
            .join(" → ")}
        </p>
      )}

      {(order.customerEmail || order.telegramChatId) && (
        <p className={styles.telegram}>
          {[
            order.customerEmail && `Кабінет: ${order.customerEmail}`,
            order.telegramChatId && "Стежить у Telegram",
          ]
            .filter(Boolean)
            .join(" · ")}
          {notifications.length > 0 &&
            ` · надіслано: ${notifications
              .map(
                (notification) =>
                  `${notification.channel === "email" ? "✉ " : ""}${getNotificationLabel(notification.type, isPickup)} ${formatKyivDateTime(notification.sentAt, "short")}`,
              )
              .join(", ")}`}
        </p>
      )}
    </article>
  );
}

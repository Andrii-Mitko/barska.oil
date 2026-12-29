import Link from "next/link";
import { formatPayment, getNextStepText } from "@/lib/shop/payment";
import { PICKUP_POINT } from "@/lib/shop/pickup";
import type { DeliveryMethod, PaymentMethod } from "@/types/order";
import styles from "./OrderSuccess.module.css";

export interface PlacedOrder {
  orderNumber: number | null;
  totalSum: number;
  deliveryMethod: DeliveryMethod;
  deliveryAddress: string;
  paymentMethod: PaymentMethod;
  prepaymentFrom?: number;
  telegramUrl: string | null;
  fromAccount: boolean;
}

interface OrderSuccessProps {
  order: PlacedOrder;
}

export default function OrderSuccess({ order }: OrderSuccessProps) {
  const isPickup = order.deliveryMethod === "pickup";

  return (
    <div className={styles.success}>
      <h1 className={styles.title}>
        {order.orderNumber
          ? `Замовлення №${order.orderNumber} прийнято`
          : "Замовлення прийнято"}
      </h1>
      <p className={styles.text}>
        Сума: <strong>{order.totalSum} ₴</strong>
      </p>
      <p className={styles.text}>
        {order.deliveryAddress}
        {isPickup && `, ${PICKUP_POINT.hours}`}
      </p>
      <p className={styles.text}>Оплата: {formatPayment(order)}</p>
      <p className={styles.text}>{getNextStepText(order)}</p>
      {order.telegramUrl && (
        <div className={styles.telegramBox}>
          <a
            className={styles.telegramButton}
            href={order.telegramUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Стежити за замовленням у Telegram
          </a>
          <p className={styles.telegramHint}>
            {isPickup
              ? "Надішлемо підтвердження і напишемо, коли замовлення можна забрати."
              : "Надішлемо підтвердження, номер ТТН і повідомимо, коли посилка прибуде у відділення."}
          </p>
        </div>
      )}
      {order.fromAccount && (
        <p className={styles.text}>
          {isPickup ? "Статус замовлення" : "Статус і відстеження посилки"} — у
          розділі{" "}
          <Link href="/account/orders" className={styles.accountLink}>
            «Мої замовлення»
          </Link>
          .
        </p>
      )}
      <Link href="/catalog" className={styles.backLink}>
        Повернутися до каталогу
      </Link>
    </div>
  );
}

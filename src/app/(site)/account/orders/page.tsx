import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCustomerSession } from "@/services/customerSession";
import { getCustomerOrders } from "@/services/customerOrders";
import AccountNav from "../_components/AccountNav/AccountNav";
import CustomerOrderCard from "./_components/CustomerOrderCard/CustomerOrderCard";
import CustomerTrackingRefresher from "./_components/CustomerTrackingRefresher/CustomerTrackingRefresher";
import styles from "../account.module.css";

export const metadata: Metadata = {
  title: "Мої замовлення",
};

export default async function CustomerOrdersPage() {
  const session = await getCustomerSession();

  if (!session) {
    redirect("/account/login?next=/account/orders");
  }

  const orders = await getCustomerOrders(session.user.id);
  const hasParcelsOnTheWay = orders.some(
    (order) => order.status === "shipped" && order.ttn,
  );

  return (
    <div className={styles.page}>
      <div className="container">
        <h1 className={styles.title}>Мої замовлення</h1>

        <AccountNav active="/account/orders" />

        {hasParcelsOnTheWay && <CustomerTrackingRefresher />}

        {orders.length === 0 ? (
          <div className={styles.empty}>
            <p>
              Тут з&apos;являться замовлення, оформлені після входу в кабінет.
            </p>
            <Link href="/catalog" className={styles.link}>
              Перейти до каталогу
            </Link>
          </div>
        ) : (
          <div className={styles.list}>
            {orders.map((order) => (
              <CustomerOrderCard key={order.id} order={order} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

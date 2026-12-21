import { connectToDatabase } from "@/lib/db/mongodb";
import { isOrderStatus } from "@/lib/orders/orderStatus";
import { getAdminOrders } from "@/services/adminOrders";
import OrderFilters from "./_components/OrderFilters/OrderFilters";
import OrderCard from "./_components/OrderCard/OrderCard";
import TrackingRefresher from "./_components/TrackingRefresher/TrackingRefresher";
import styles from "./orders.module.css";

export const dynamic = "force-dynamic";

interface AdminOrdersPageProps {
  searchParams: Promise<{ status?: string; q?: string }>;
}

export default async function AdminOrdersPage({
  searchParams,
}: AdminOrdersPageProps) {
  const params = await searchParams;
  const status = isOrderStatus(params.status) ? params.status : null;
  const query = (params.q ?? "").trim().slice(0, 100);

  await connectToDatabase();

  const { orders, counts, hasMore } = await getAdminOrders({ status, query });

  return (
    <div>
      <h1 className={styles.title}>Заявки</h1>

      <OrderFilters status={status} query={query} counts={counts} />

      {counts.shipped > 0 && <TrackingRefresher />}

      {orders.length === 0 ? (
        <p className={styles.empty}>
          {query ? "Нічого не знайшли." : "Тут поки порожньо."}
        </p>
      ) : (
        <div className={styles.list}>
          {orders.map((order) => (
            <OrderCard key={String(order._id)} order={order} />
          ))}
        </div>
      )}

      {hasMore && (
        <p className={styles.more}>
          Показано 100 найновіших. Щоб знайти старіші, скористайтеся пошуком.
        </p>
      )}
    </div>
  );
}

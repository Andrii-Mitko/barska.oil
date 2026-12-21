import Link from "next/link";
import Form from "next/form";
import {
  ORDER_STATUSES,
  ORDER_STATUS_TAB_LABELS,
} from "@/lib/orders/orderStatus";
import type { OrderStatusCounts } from "@/services/adminOrders";
import type { OrderStatus } from "@/types/order";
import styles from "./OrderFilters.module.css";

interface OrderFiltersProps {
  status: OrderStatus | null;
  query: string;
  counts: OrderStatusCounts;
}

function buildHref(status: OrderStatus | null, query: string): string {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (query) params.set("q", query);

  const search = params.toString();
  return search ? `/admin/orders?${search}` : "/admin/orders";
}

export default function OrderFilters({
  status,
  query,
  counts,
}: OrderFiltersProps) {
  const tabs = [
    { value: null, label: "Усі", count: counts.all },
    ...ORDER_STATUSES.map((value) => ({
      value,
      label: ORDER_STATUS_TAB_LABELS[value],
      count: counts[value],
    })),
  ];

  return (
    <div className={styles.filters}>
      <nav className={styles.tabs} aria-label="Статуси замовлень">
        {tabs.map((tab) => {
          const isActive = tab.value === status;

          return (
            <Link
              key={tab.value ?? "all"}
              href={buildHref(tab.value, query)}
              className={isActive ? `${styles.tab} ${styles.tabActive}` : styles.tab}
              aria-current={isActive ? "page" : undefined}
            >
              {tab.label}
              <span className={styles.count}>{tab.count}</span>
            </Link>
          );
        })}
      </nav>

      <Form action="/admin/orders" className={styles.search} role="search">
        {status && <input type="hidden" name="status" value={status} />}
        <input
          className={styles.searchInput}
          type="search"
          name="q"
          defaultValue={query}
          placeholder="№, телефон, ім'я, пошта або ТТН"
          aria-label="Пошук замовлень"
        />
        <button type="submit" className={styles.searchButton}>
          Знайти
        </button>
        {query && (
          <Link href={buildHref(status, "")} className={styles.reset}>
            Скинути
          </Link>
        )}
      </Form>
    </div>
  );
}

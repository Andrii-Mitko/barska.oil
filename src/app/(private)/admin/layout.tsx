import AdminNav from "./AdminNav";
import styles from "./admin.module.css";

// Адмінка завжди показує свіжі дані з бази, а не знімок на момент деплою
export const dynamic = "force-dynamic";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={styles.layout}>
      <AdminNav />
      <div className={styles.content}>{children}</div>
    </div>
  );
}

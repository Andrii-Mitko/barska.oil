import styles from "./FormMessage.module.css";

interface FormMessageProps {
  error?: string | null;
  success?: string | null;
}

// Результат дії у формі адмінки: помилка червоним, успіх зеленим
export default function FormMessage({ error, success }: FormMessageProps) {
  if (error) {
    return (
      <div className={styles.error} role="alert">
        {error}
      </div>
    );
  }

  if (success) {
    return (
      <div className={styles.success} role="status">
        {success}
      </div>
    );
  }

  return null;
}

import styles from "./DeliveryNote.module.css";

interface DeliveryNoteProps {
  // null — місто ще не обрали або замовлення заважке для підрахунку
  price: number | null;
  // Комбікорм роблять інші заводи, про ціну від виробника з ним не пишемо
  isOwnProduction: boolean;
}

export default function DeliveryNote({
  price,
  isOwnProduction,
}: DeliveryNoteProps) {
  if (price === null && !isOwnProduction) return null;

  return (
    <div className={styles.note}>
      {price !== null && (
        <p className={styles.price} aria-live="polite">
          Доставка за тарифом Нової Пошти приблизно <strong>{price} ₴</strong>
        </p>
      )}
      {isOwnProduction && (
        <p className={styles.producer}>Ціна від виробника, без переплат</p>
      )}
    </div>
  );
}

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
          Доставка приблизно <strong>{price} ₴</strong>, сплатите Новій Пошті.
        </p>
      )}
      {isOwnProduction && (
        <p className={styles.producer}>
          <strong>Ціна від виробника</strong>, без націнки за «безкоштовну»
          доставку. Ви платите лише за товар, а доставку — за тарифом Нової
          Пошти.
        </p>
      )}
    </div>
  );
}

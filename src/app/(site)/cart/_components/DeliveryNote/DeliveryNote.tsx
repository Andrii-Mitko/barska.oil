import styles from "./DeliveryNote.module.css";

interface DeliveryNoteProps {
  // null — місто ще не обрали або замовлення заважке для підрахунку
  price: number | null;
}

export default function DeliveryNote({ price }: DeliveryNoteProps) {
  if (price === null) return null;

  return (
    <p className={styles.note} aria-live="polite">
      Доставка за тарифом Нової Пошти приблизно <strong>{price} ₴</strong>
    </p>
  );
}

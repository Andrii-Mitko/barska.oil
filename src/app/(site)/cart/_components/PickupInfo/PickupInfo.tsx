import { PICKUP_POINT } from "@/lib/shop/pickup";
import styles from "./PickupInfo.module.css";

export default function PickupInfo() {
  return (
    <div className={styles.info}>
      <p className={styles.address}>{PICKUP_POINT.address}</p>
      <p>{PICKUP_POINT.hours}</p>
      <p className={styles.note}>
        Приїжджайте після нашого дзвінка: скажемо, коли замовлення готове.
      </p>
      <a
        className={styles.link}
        href={PICKUP_POINT.mapUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
        Показати на мапі
      </a>
    </div>
  );
}

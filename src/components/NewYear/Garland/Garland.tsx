import styles from "./Garland.module.css";

const BULBS = 30;

export default function Garland() {
  return (
    <div className={styles.garland} aria-hidden="true">
      {Array.from({ length: BULBS }, (_, i) => (
        <span key={i} className={styles.bulb} />
      ))}
    </div>
  );
}

import { useId, type Ref } from "react";
import styles from "./RadioCards.module.css";

export interface RadioCardOption<T extends string> {
  value: T;
  label: string;
  hint?: string;
}

interface RadioCardsProps<T extends string> {
  name: string;
  legend: string;
  options: RadioCardOption<T>[];
  value: T | undefined;
  onChange: (value: T) => void;
  // Сюди форма ставить фокус, якщо нічого не обрали
  firstInputRef?: Ref<HTMLInputElement>;
  error?: string;
}

export default function RadioCards<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
  firstInputRef,
  error,
}: RadioCardsProps<T>) {
  const errorId = useId();

  return (
    <fieldset
      className={styles.fieldset}
      aria-describedby={error ? errorId : undefined}
    >
      <legend className={styles.legend}>{legend}</legend>

      {options.map((option, index) => (
        <label key={option.value} className={styles.card}>
          <input
            ref={index === 0 ? firstInputRef : undefined}
            className={styles.input}
            type="radio"
            name={name}
            value={option.value}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          <span className={styles.text}>
            <span className={styles.label}>{option.label}</span>
            {option.hint && <span className={styles.hint}>{option.hint}</span>}
          </span>
        </label>
      ))}

      {error && (
        <span id={errorId} className={styles.error} role="alert">
          {error}
        </span>
      )}
    </fieldset>
  );
}

import { applyLabelPreset } from "@/lib/label/labelPresets";
import { LABEL_FIELDS, LABEL_VALUE_MAX } from "@/lib/label/labelFields";
import type { ILabelInfo } from "@/types/label";
import styles from "./LabelFields.module.css";

interface LabelFieldsProps {
  value: ILabelInfo;
  onChange: (value: ILabelInfo) => void;
  // Готові тексти для порожніх полів, якщо етикетка цього виду товару відома
  preset?: ILabelInfo;
}

export default function LabelFields({
  value,
  onChange,
  preset,
}: LabelFieldsProps) {
  return (
    <fieldset className={styles.fieldset}>
      <legend className={styles.legend}>Дані з етикетки</legend>

      <p className={styles.hint}>
        На сторінці товару видно лише заповнені поля.
      </p>

      {preset && (
        <div className={styles.preset}>
          <button
            type="button"
            className={styles.presetButton}
            onClick={() => onChange(applyLabelPreset(value, preset))}
          >
            Заповнити порожні поля
          </button>
          <p className={styles.hint}>
            Звірте тексти з етикеткою саме цього товару і натисніть «Зберегти».
          </p>
        </div>
      )}

      {LABEL_FIELDS.map(({ key, title, placeholder }) => (
        <div key={key} className={styles.field}>
          <label className={styles.label} htmlFor={`label-${key}`}>
            {title}
          </label>
          <textarea
            id={`label-${key}`}
            className={styles.textarea}
            rows={2}
            maxLength={LABEL_VALUE_MAX}
            placeholder={placeholder}
            value={value[key] ?? ""}
            onChange={(event) =>
              onChange({ ...value, [key]: event.target.value })
            }
          />
        </div>
      ))}
    </fieldset>
  );
}

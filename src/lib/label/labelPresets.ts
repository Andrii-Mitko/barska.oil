import { SELLER } from "@/lib/shop/seller";
import type { ILabelInfo } from "@/types/label";
import type { PressType } from "@/types/product";

const MANUFACTURER = `${SELLER.shortName}, ${SELLER.address}`;

// Тексти з етикетки олії. Маси нетто тут немає: вона своя для кожного об'єму.
export const OIL_LABEL_PRESETS: Record<PressType, ILabelInfo> = {
  refined: {
    composition:
      "Олія соняшникова рафінована, дезодорована, виморожена, марки П. Без ГМО",
    nutrition:
      "899 ккал / 3761 кДж, жири 99,9 г, білки 0 г, вуглеводи 0 г, вітамін Е 80 мг",
    shelfLife:
      "18 місяців. Дата «Краще спожити до» вказана на упаковці. Після відкриття: 80 діб за температури від 0 до +11 °C або 40 діб від +11 до +25 °C",
    manufacturer: MANUFACTURER,
    standard: "ДСТУ 4492:2005",
  },
  "cold-pressed": {
    composition:
      "Олія соняшникова нерафінована, холодного пресування, першого віджиму",
    shelfLife: "12 місяців. Дата «Краще спожити до» вказана на упаковці",
    manufacturer: MANUFACTURER,
  },
};

/** Заповнює лише порожні поля: введене вручну не перезаписуємо */
export function applyLabelPreset(
  label: ILabelInfo,
  preset: ILabelInfo,
): ILabelInfo {
  const result = { ...label };

  for (const key of Object.keys(preset) as (keyof ILabelInfo)[]) {
    if (!result[key]?.trim()) result[key] = preset[key];
  }

  return result;
}

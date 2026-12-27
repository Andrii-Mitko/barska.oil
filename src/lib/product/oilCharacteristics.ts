import { SELLER } from "@/lib/shop/seller";
import type { IProduct, PressType } from "@/types/product";

export interface Characteristic {
  title: string;
  value: string;
}

const MANUFACTURER: Characteristic = {
  title: "Виробник",
  value: `${SELLER.shortName}, ${SELLER.address}`,
};

// Тексти з етикеток. Вони однакові для всіх об'ємів одного виду олії
const OIL_CHARACTERISTICS: Record<PressType, Characteristic[]> = {
  refined: [
    {
      title: "Склад",
      value:
        "Олія соняшникова рафінована, дезодорована, виморожена, марки П. Без ГМО",
    },
    {
      title: "Харчова цінність у 100 г",
      value:
        "899 ккал / 3761 кДж, жири 99,9 г, білки 0 г, вуглеводи 0 г, вітамін Е 80 мг",
    },
    {
      title: "Термін придатності",
      value:
        "18 місяців. Дата «Краще спожити до» вказана на упаковці. Після відкриття: 80 діб за температури від 0 до +11 °C або 40 діб від +11 до +25 °C",
    },
    MANUFACTURER,
    { title: "Стандарт", value: "ДСТУ 4492:2005" },
  ],
  "cold-pressed": [
    {
      title: "Склад",
      value:
        "Олія соняшникова нерафінована, холодного пресування, першого віджиму",
    },
    {
      title: "Термін придатності",
      value: "12 місяців. Дата «Краще спожити до» вказана на упаковці",
    },
    MANUFACTURER,
  ],
};

// Маса нетто за об'ємом у мл. Додаємо лише те, що точно є на етикетці
const NET_WEIGHTS: Record<PressType, Record<number, string>> = {
  refined: { 5000: "4600 г" },
  "cold-pressed": {},
};

export function getOilCharacteristics({
  pressType,
  volumeMl,
}: Pick<IProduct, "pressType" | "volumeMl">): Characteristic[] {
  // У базі може трапитися вид олії, для якого текстів ще немає
  const characteristics = OIL_CHARACTERISTICS[pressType] ?? [];
  const netWeight = NET_WEIGHTS[pressType]?.[volumeMl];

  return netWeight
    ? [...characteristics, { title: "Маса нетто", value: netWeight }]
    : characteristics;
}

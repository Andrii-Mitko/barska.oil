import { SELLER } from "@/lib/shop/seller";
import type { CategorySlug } from "@/types/category";

export interface Characteristic {
  title: string;
  value: string;
}

interface OilLabel {
  characteristics: Characteristic[];
  // Об'єм у мл → маса нетто. Додаємо лише те, що точно є на етикетці
  netWeights: Record<number, string>;
}

const PRODUCTION_ADDRESS: Characteristic = {
  title: "Адреса виробництва",
  value: SELLER.address,
};

// Тексти з етикеток. Вони однакові для всіх об'ємів одного виду олії
const OIL_LABELS: Record<CategorySlug, OilLabel> = {
  "sunflower-refined": {
    characteristics: [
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
      PRODUCTION_ADDRESS,
      { title: "Стандарт", value: "ДСТУ 4492:2005" },
    ],
    netWeights: {
      1000: "920 г",
      3000: "2760 г",
      5000: "4600 г",
      10000: "9200 г",
    },
  },
  "sunflower-cold-pressed": {
    characteristics: [
      {
        title: "Склад",
        value:
          "Олія соняшникова нерафінована, холодного пресування, першого віджиму",
      },
      {
        title: "Термін придатності",
        value: "12 місяців. Дата «Краще спожити до» вказана на упаковці",
      },
      PRODUCTION_ADDRESS,
    ],
    netWeights: {},
  },
  rapeseed: {
    characteristics: [
      {
        title: "Склад",
        value:
          "Олія ріпакова нерафінована, вищого ґатунку, холодного пресування, першого віджиму. Без ГМО",
      },
      {
        title: "Харчова цінність у 100 г",
        value:
          "897 ккал / 3756 кДж, жири 99,6 г, білки 0 г, вуглеводи 0 г, вітамін Е 23 мг",
      },
      {
        title: "Термін придатності",
        value:
          "24 місяці. Дата виробництва вказана на упаковці. Після відкриття: 12 місяців",
      },
      PRODUCTION_ADDRESS,
      { title: "Стандарт", value: "ДСТУ 8175:2015" },
    ],
    netWeights: { 1000: "920 г", 5000: "4600 г" },
  },
};

export function getOilCharacteristics(
  category: CategorySlug,
  volumeMl: number,
): Characteristic[] {
  const label = OIL_LABELS[category];
  // У базі може з'явитися категорія, для якої текстів ще немає
  if (!label) return [];

  const netWeight = label.netWeights[volumeMl];

  return netWeight
    ? [...label.characteristics, { title: "Маса нетто", value: netWeight }]
    : label.characteristics;
}

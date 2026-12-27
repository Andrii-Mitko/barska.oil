import type { ILabelInfo } from "@/types/label";

export const LABEL_VALUE_MAX = 600;

interface LabelField {
  key: keyof ILabelInfo;
  title: string;
  placeholder: string;
}

// Порядок однаковий в адмінці та на сторінці товару
export const LABEL_FIELDS: LabelField[] = [
  {
    key: "composition",
    title: "Склад",
    placeholder: "Олія соняшникова рафінована, дезодорована",
  },
  { key: "netWeight", title: "Маса нетто", placeholder: "4600 г" },
  {
    key: "nutrition",
    title: "Харчова цінність у 100 г",
    placeholder: "899 ккал / 3761 кДж, жири 99,9 г, білки 0 г, вуглеводи 0 г",
  },
  {
    key: "shelfLife",
    title: "Термін придатності",
    placeholder: "Скільки місяців від дати виготовлення",
  },
  {
    key: "storage",
    title: "Умови зберігання",
    placeholder: "Температура, темне місце",
  },
  {
    key: "manufacturer",
    title: "Виробник",
    placeholder: "Назва та адреса виробництва",
  },
  { key: "standard", title: "Стандарт", placeholder: "ДСТУ 4492:2005" },
];

export interface LabelRow {
  title: string;
  value: string;
}

export function getLabelRows(label: ILabelInfo | null | undefined): LabelRow[] {
  return LABEL_FIELDS.flatMap(({ key, title }) => {
    const value = label?.[key]?.trim();
    return value ? [{ title, value }] : [];
  });
}

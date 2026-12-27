import { Schema } from "mongoose";
import type { ILabelInfo } from "@/types/label";

/** Вкладена схема для товарів: олії, комбікорму та макухи */
export const LabelInfoSchema = new Schema<ILabelInfo>(
  {
    composition: String,
    netWeight: String,
    nutrition: String,
    shelfLife: String,
    storage: String,
    manufacturer: String,
    standard: String,
  },
  { _id: false },
);

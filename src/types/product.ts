import type { Types } from "mongoose";
import type { ILabelInfo } from "@/types/label";

export type PressType = "refined" | "cold-pressed";

export interface IProduct {
  _id: string;
  sku: string;
  name: string;
  slug: string;
  category: Types.ObjectId;
  pressType: PressType;
  volumeMl: number;
  unitsPerBox: number;
  price: number;
  inStock: boolean;
  images: string[];
  description?: string;
  vitaminE?: boolean;
  label?: ILabelInfo;
  createdAt: Date;
  updatedAt: Date;
}

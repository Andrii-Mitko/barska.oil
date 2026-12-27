import type { ILabelInfo } from "@/types/label";

export interface IMakukha {
  _id: string;
  name: string;
  pricePerKg: number;
  inStock: boolean;
  image?: string;
  description?: string;
  label?: ILabelInfo;
  createdAt: Date;
  updatedAt: Date;
}

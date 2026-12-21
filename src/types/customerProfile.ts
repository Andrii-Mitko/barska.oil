import type { NpDeliverySelection } from "@/types/novaPoshta";

export interface ICustomerProfile {
  _id: string;
  userId: string;
  name?: string;
  phone?: string;
  delivery?: NpDeliverySelection;
  createdAt: Date;
  updatedAt: Date;
}

export interface CustomerProfileData {
  name: string;
  email: string;
  phone: string;
  delivery: NpDeliverySelection | null;
}

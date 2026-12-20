import type { WarehouseKind } from "@/types/novaPoshta";

export type OrderStatus = "new" | "processed" | "cancelled";

export type OrderItemUnit = "шт" | "кг";

export interface OrderItem {
  productSlug: string;
  productName: string;
  quantity: number;
  pricePerUnit: number;
  unit?: OrderItemUnit;
  weightKg?: number;
}

export interface OrderDelivery {
  provider: "nova_poshta";
  cityRef: string;
  cityName: string;
  warehouseRef: string;
  warehouseNumber: string;
  warehouseName: string;
  warehouseKind: WarehouseKind;
}

export interface IOrder {
  _id: string;
  orderNumber?: number;
  customerName: string;
  phone: string;
  delivery?: OrderDelivery;
  deliveryAddress: string;
  items: OrderItem[];
  totalSum: number;
  status: OrderStatus;
  createdAt: Date;
  updatedAt: Date;
}

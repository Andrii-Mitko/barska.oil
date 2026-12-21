import type { WarehouseKind } from "@/types/novaPoshta";

export type OrderStatus =
  | "new"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "returned";

export interface OrderStatusChange {
  status: OrderStatus;
  changedAt: Date;
}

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

export interface OrderTracking {
  statusCode: number;
  status: string;
  scheduledDeliveryDate?: string | null;
  checkedAt: Date;
  changedAt: Date;
}

export interface OrderTrackingEvent {
  statusCode: number;
  status: string;
  at: Date;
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
  statusHistory?: OrderStatusChange[];
  ttn?: string;
  tracking?: OrderTracking;
  trackingHistory?: OrderTrackingEvent[];
  managerComment?: string;
  createdAt: Date;
  updatedAt: Date;
}

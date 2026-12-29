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

export type DeliveryMethod = "nova_poshta" | "pickup";

export type PaymentMethod =
  | "cash_on_delivery"
  | "bank_transfer"
  | "cash_on_pickup"
  | "card_on_pickup"
  | "transfer_on_pickup";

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

export type CustomerNotificationType =
  | "received"
  | "confirmed"
  | "shipped"
  | "ttn"
  | "arrived"
  | "delivered"
  | "cancelled";

export type NotificationChannel = "telegram" | "email";

export interface OrderNotification {
  type: CustomerNotificationType;
  // У записів до появи листів каналу немає — це Telegram
  channel?: NotificationChannel;
  sentAt: Date;
}

export interface IOrder {
  _id: string;
  orderNumber?: number;
  customerName: string;
  phone: string;
  // У замовлень до появи вибору цих полів немає: Нова Пошта і передоплата
  deliveryMethod?: DeliveryMethod;
  paymentMethod?: PaymentMethod;
  // Передоплата за післяплатою, «від» у гривнях. Немає — без передоплати
  prepaymentFrom?: number;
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
  // Побажання покупця з форми замовлення (бачить лише магазин)
  customerComment?: string;
  // Замовлення з кабінету: id користувача й підтверджена пошта для листів
  userId?: string;
  customerEmail?: string;
  // Підписка покупця на сповіщення в Telegram
  telegramToken?: string;
  telegramChatId?: number;
  notifications?: OrderNotification[];
  // Власнику в Telegram ще не дійшло; знімається після успішної відправки
  adminNotifyPending?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

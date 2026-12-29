import { Schema, model, models, Model } from "mongoose";
import { ORDER_STATUSES } from "@/lib/orders/orderStatus";
import { DELIVERY_METHODS, PAYMENT_METHODS } from "@/lib/shop/payment";
import type { IOrder } from "@/types/order";

const OrderItemSchema = new Schema(
  {
    productSlug: { type: String, required: true },
    productName: { type: String, required: true },
    quantity: { type: Number, required: true },
    pricePerUnit: { type: Number, required: true },
    unit: {
      type: String,
      enum: ["шт", "кг"],
      default: "шт",
    },
    weightKg: {
      type: Number,
      min: 0,
    },
  },
  { _id: false },
);

const OrderDeliverySchema = new Schema(
  {
    provider: { type: String, enum: ["nova_poshta"], required: true },
    cityRef: { type: String, required: true },
    cityName: { type: String, required: true },
    warehouseRef: { type: String, required: true },
    warehouseNumber: { type: String, required: true },
    warehouseName: { type: String, required: true },
    warehouseKind: {
      type: String,
      enum: ["branch", "postomat"],
      required: true,
    },
  },
  { _id: false },
);

const OrderStatusChangeSchema = new Schema(
  {
    status: { type: String, enum: ORDER_STATUSES, required: true },
    changedAt: { type: Date, required: true },
  },
  { _id: false },
);

const OrderTrackingSchema = new Schema(
  {
    statusCode: { type: Number, required: true },
    status: { type: String, required: true },
    scheduledDeliveryDate: { type: String },
    checkedAt: { type: Date, required: true },
    changedAt: { type: Date, required: true },
  },
  { _id: false },
);

const OrderTrackingEventSchema = new Schema(
  {
    statusCode: { type: Number, required: true },
    status: { type: String, required: true },
    at: { type: Date, required: true },
  },
  { _id: false },
);

const OrderNotificationSchema = new Schema(
  {
    type: {
      type: String,
      enum: [
        "received",
        "confirmed",
        "shipped",
        "ttn",
        "arrived",
        "delivered",
        "cancelled",
      ],
      required: true,
    },
    channel: { type: String, enum: ["telegram", "email"] },
    sentAt: { type: Date, required: true },
  },
  { _id: false },
);

const OrderSchema = new Schema<IOrder>(
  {
    // У старих заявок номера немає, тому sparse
    orderNumber: { type: Number, unique: true, sparse: true },
    customerName: { type: String, required: true },
    phone: { type: String, required: true },
    // У старих заявок способу доставки й оплати немає
    deliveryMethod: { type: String, enum: DELIVERY_METHODS },
    paymentMethod: { type: String, enum: PAYMENT_METHODS },
    prepaymentFrom: { type: Number, min: 0 },
    delivery: { type: OrderDeliverySchema },
    // Готовий рядок адреси: для адмінки, Telegram і старих заявок
    deliveryAddress: { type: String, required: true },
    items: { type: [OrderItemSchema], required: true },
    totalSum: { type: Number, required: true },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: "new",
    },
    statusHistory: { type: [OrderStatusChangeSchema], default: undefined },
    ttn: { type: String, trim: true },
    // Що каже Нова Пошта про посилку: поточний статус і наша історія змін
    tracking: { type: OrderTrackingSchema },
    trackingHistory: { type: [OrderTrackingEventSchema], default: undefined },
    managerComment: { type: String, trim: true, maxlength: 1000 },
    customerComment: { type: String, trim: true, maxlength: 500 },
    userId: { type: String, index: true },
    customerEmail: { type: String },
    telegramToken: { type: String, unique: true, sparse: true },
    telegramChatId: { type: Number },
    notifications: { type: [OrderNotificationSchema], default: undefined },
    adminNotifyPending: { type: Boolean },
  },
  { timestamps: true },
);

OrderSchema.index({ status: 1, createdAt: -1 });

export const Order: Model<IOrder> =
  models.Order || model<IOrder>("Order", OrderSchema);

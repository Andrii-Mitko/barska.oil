import { Schema, model, models, Model } from "mongoose";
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

const OrderSchema = new Schema<IOrder>(
  {
    // У старих заявок номера немає, тому sparse
    orderNumber: { type: Number, unique: true, sparse: true },
    customerName: { type: String, required: true },
    phone: { type: String, required: true },
    delivery: { type: OrderDeliverySchema },
    // Готовий рядок адреси: для адмінки, Telegram і старих заявок
    deliveryAddress: { type: String, required: true },
    items: { type: [OrderItemSchema], required: true },
    totalSum: { type: Number, required: true },
    status: {
      type: String,
      enum: ["new", "processed", "cancelled"],
      default: "new",
    },
  },
  { timestamps: true },
);

export const Order: Model<IOrder> =
  models.Order || model<IOrder>("Order", OrderSchema);

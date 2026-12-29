import { connectToDatabase } from "@/lib/db/mongodb";
import { Order } from "@/models/Order";
import type {
  DeliveryMethod,
  OrderItem,
  OrderStatus,
  OrderTracking,
  OrderTrackingEvent,
  PaymentMethod,
} from "@/types/order";

const MAX_ORDERS = 50;

export interface CustomerOrderView {
  id: string;
  orderNumber: number | null;
  createdAt: Date;
  status: OrderStatus;
  items: OrderItem[];
  totalSum: number;
  deliveryMethod?: DeliveryMethod;
  deliveryAddress: string;
  paymentMethod?: PaymentMethod;
  prepaymentFrom?: number;
  ttn: string | null;
  tracking: OrderTracking | null;
  trackingHistory: OrderTrackingEvent[];
}

interface CustomerOrderDocument {
  _id: { toString(): string };
  orderNumber?: number;
  createdAt: Date;
  status: OrderStatus;
  items: OrderItem[];
  totalSum: number;
  deliveryMethod?: DeliveryMethod;
  deliveryAddress: string;
  paymentMethod?: PaymentMethod;
  prepaymentFrom?: number;
  ttn?: string;
  tracking?: OrderTracking;
  trackingHistory?: OrderTrackingEvent[];
}

// Лише замовлення, оформлені після входу в кабінет
export async function getCustomerOrders(
  userId: string,
): Promise<CustomerOrderView[]> {
  await connectToDatabase();

  const orders = (await Order.find({ userId })
    .select(
      "orderNumber createdAt status items totalSum deliveryMethod deliveryAddress paymentMethod prepaymentFrom ttn tracking trackingHistory",
    )
    .sort({ createdAt: -1 })
    .limit(MAX_ORDERS)
    .lean()) as unknown as CustomerOrderDocument[];

  return orders.map((order) => ({
    id: order._id.toString(),
    orderNumber: order.orderNumber ?? null,
    createdAt: order.createdAt,
    status: order.status,
    items: order.items.map((item) => ({
      productSlug: item.productSlug,
      productName: item.productName,
      quantity: item.quantity,
      pricePerUnit: item.pricePerUnit,
      unit: item.unit,
    })),
    totalSum: order.totalSum,
    deliveryMethod: order.deliveryMethod,
    deliveryAddress: order.deliveryAddress,
    paymentMethod: order.paymentMethod,
    prepaymentFrom: order.prepaymentFrom,
    ttn: order.ttn || null,
    tracking: order.tracking ?? null,
    trackingHistory: order.trackingHistory ?? [],
  }));
}

import { connectToDatabase } from "@/lib/db/mongodb";
import { getReviewPath } from "@/lib/reviews/reviewToken";
import { Order } from "@/models/Order";
import { Review } from "@/models/Review";
import type {
  DeliveryMethod,
  OrderItem,
  OrderStatus,
  OrderTracking,
  OrderTrackingEvent,
  PaymentMethod,
} from "@/types/order";
import type { IReview } from "@/types/review";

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
  // Посилання на відгук: отримане замовлення, на яке відгуку ще немає
  reviewPath: string | null;
  // Оцінка, яку покупець уже поставив
  reviewRating: number | null;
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

  const deliveredIds = orders
    .filter((order) => order.status === "delivered")
    .map((order) => order._id.toString());

  const reviews = await Review.find({ orderId: { $in: deliveredIds } })
    .select("orderId rating")
    .lean<Pick<IReview, "orderId" | "rating">[]>();
  const ratings = new Map(
    reviews.map(({ orderId, rating }) => [orderId, rating]),
  );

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
    reviewPath:
      order.status === "delivered" && !ratings.has(order._id.toString())
        ? getReviewPath(order._id.toString())
        : null,
    reviewRating: ratings.get(order._id.toString()) ?? null,
  }));
}

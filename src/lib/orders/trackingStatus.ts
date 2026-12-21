import type { OrderStatus } from "@/types/order";

// Коди статусів трекінгу НП (TrackingDocument.getStatusDocuments)
const DELIVERED_CODES = new Set([9, 10, 11, 106]);
const RETURNED_CODES = new Set([102, 103, 108]);
const ARRIVED_CODES = new Set([7, 8]);
const PROBLEM_CODES = new Set([2, 3, 105, 111]);

export const TTN_NOT_FOUND_CODE = 3;

export function isArrivedCode(statusCode: number): boolean {
  return ARRIVED_CODES.has(statusCode);
}

export type TrackingTone = "progress" | "arrived" | "delivered" | "problem";

export function getTrackingTone(statusCode: number): TrackingTone {
  if (DELIVERED_CODES.has(statusCode)) return "delivered";
  if (ARRIVED_CODES.has(statusCode)) return "arrived";
  if (RETURNED_CODES.has(statusCode) || PROBLEM_CODES.has(statusCode)) {
    return "problem";
  }
  return "progress";
}

// Забрали посилку → «Отримане», відмовились → «Повернення». Інше не чіпаємо.
export function orderStatusFromTracking(
  statusCode: number,
): OrderStatus | null {
  if (DELIVERED_CODES.has(statusCode)) return "delivered";
  if (RETURNED_CODES.has(statusCode)) return "returned";
  return null;
}

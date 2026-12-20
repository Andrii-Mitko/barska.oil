import { Counter } from "@/models/Counter";

const FIRST_ORDER_NUMBER = 1001;

// $inc атомарний: два одночасні замовлення не отримають однаковий номер
export async function getNextOrderNumber(): Promise<number> {
  const counter = await Counter.findOneAndUpdate(
    { _id: "order" },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: "after" },
  ).lean();

  if (!counter) {
    throw new Error("Не вдалося отримати номер замовлення");
  }

  return FIRST_ORDER_NUMBER - 1 + counter.seq;
}

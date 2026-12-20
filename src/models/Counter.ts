import { Schema, model, models, Model } from "mongoose";
import type { ICounter } from "@/types/counter";

const CounterSchema = new Schema<ICounter>(
  {
    _id: { type: String, required: true },
    seq: { type: Number, required: true },
  },
  { versionKey: false },
);

export const Counter: Model<ICounter> =
  models.Counter || model<ICounter>("Counter", CounterSchema);

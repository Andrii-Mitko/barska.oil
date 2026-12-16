import { Schema, model, models, Model } from "mongoose";
import type { IRateLimit } from "@/types/rateLimit";

// Кожен документ — одна спроба. MongoDB сама видаляє їх через годину (TTL-індекс).
const RateLimitSchema = new Schema<IRateLimit>({
  key: {
    type: String,
    required: true,
    index: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 60 * 60,
  },
});

export const RateLimit: Model<IRateLimit> =
  models.RateLimit || model<IRateLimit>("RateLimit", RateLimitSchema);

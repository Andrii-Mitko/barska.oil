import { Schema, model, models, Model } from "mongoose";
import { REVIEW_STATUSES, REVIEW_TEXT_MAX } from "@/lib/reviews/reviewRules";
import type { IReview } from "@/types/review";

const ReviewSchema = new Schema<IReview>({
  source: { type: String, enum: ["prom", "site"], required: true },
  promKey: { type: String, unique: true, sparse: true },
  orderId: { type: String, unique: true, sparse: true },
  authorName: { type: String, required: true, trim: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  text: { type: String, trim: true, maxlength: REVIEW_TEXT_MAX },
  productSlugs: { type: [String], default: [] },
  productNames: { type: [String], default: [] },
  status: { type: String, enum: REVIEW_STATUSES, default: "visible" },
  writtenAt: { type: Date, required: true },
});

ReviewSchema.index({ status: 1, writtenAt: -1 });

export const Review: Model<IReview> =
  models.Review || model<IReview>("Review", ReviewSchema);

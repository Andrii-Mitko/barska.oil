import { Schema, model, models, Model } from "mongoose";

// Один запис: як пройшло останнє оновлення відгуків з Prom
export interface IPromReviewSync {
  _id: string;
  checkedAt: Date;
  // Перше завантаження йде частинами: з якої сторінки продовжити
  nextPage: number;
  isFullyLoaded: boolean;
  error?: string;
}

const PromReviewSyncSchema = new Schema<IPromReviewSync>(
  {
    _id: { type: String, required: true },
    checkedAt: { type: Date, required: true },
    nextPage: { type: Number, default: 1 },
    isFullyLoaded: { type: Boolean, default: false },
    error: { type: String },
  },
  { versionKey: false },
);

export const PromReviewSync: Model<IPromReviewSync> =
  models.PromReviewSync ||
  model<IPromReviewSync>("PromReviewSync", PromReviewSyncSchema);

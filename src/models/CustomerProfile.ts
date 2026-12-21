import { Schema, model, models, Model } from "mongoose";
import type { ICustomerProfile } from "@/types/customerProfile";

const CustomerProfileSchema = new Schema<ICustomerProfile>(
  {
    // id користувача з better-auth
    userId: { type: String, required: true, unique: true },
    name: { type: String, trim: true, maxlength: 100 },
    phone: { type: String, trim: true },
    // Обране відділення НП у тому ж вигляді, що й у кошику
    delivery: { type: Schema.Types.Mixed },
  },
  { timestamps: true },
);

export const CustomerProfile: Model<ICustomerProfile> =
  models.CustomerProfile ||
  model<ICustomerProfile>("CustomerProfile", CustomerProfileSchema);

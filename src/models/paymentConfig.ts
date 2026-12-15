import mongoose, { Schema, Document } from "mongoose";

export interface PaymentConfigInterface extends Document {
  provider: string;
  mode: "test" | "live";
  keyId: string;
  keySecret: string;
  webhookSecret?: string;
  currency: string;
  isEnabled: boolean;
  cashfreeEnabled?: boolean;
  cashfreeMode?: "test" | "live";
  cashfreeAppId?: string;
  cashfreeSecretKey?: string;
  updatedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

const paymentConfigSchema: Schema = new Schema(
  {
    provider: { type: String, default: "razorpay" },
    mode: { type: String, enum: ["test", "live"], default: "test" },
    keyId: { type: String, default: "", trim: true },
    keySecret: { type: String, default: "", trim: true },
    webhookSecret: { type: String, default: "", trim: true },
    currency: { type: String, default: "INR", trim: true },
    isEnabled: { type: Boolean, default: true },
    cashfreeEnabled: { type: Boolean, default: false },
    cashfreeMode: { type: String, enum: ["test", "live"], default: "test" },
    cashfreeAppId: { type: String, default: "", trim: true },
    cashfreeSecretKey: { type: String, default: "", trim: true },
    updatedBy: { type: String, default: "" },
  },
  { timestamps: true }
);

if (mongoose.models && mongoose.models.PaymentConfig) {
  delete (mongoose.models as any).PaymentConfig;
}

const PaymentConfig = mongoose.model<PaymentConfigInterface>(
  "PaymentConfig",
  paymentConfigSchema
);

export default PaymentConfig;

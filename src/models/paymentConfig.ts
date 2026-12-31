import mongoose, { Schema, Document } from "mongoose";

export interface PaymentConfigInterface extends Document {
  provider: string;
  mode: "test" | "live";
  keyId: string;
  keySecret: string;
  webhookSecret?: string;
  testKeyId?: string;
  testKeySecret?: string;
  testWebhookSecret?: string;
  liveKeyId?: string;
  liveKeySecret?: string;
  liveWebhookSecret?: string;
  currency: string;
  isEnabled: boolean;
  cashfreeEnabled?: boolean;
  cashfreeMode?: "test" | "live";
  cashfreeAppId?: string;
  cashfreeSecretKey?: string;
  cashfreeTestAppId?: string;
  cashfreeTestSecretKey?: string;
  cashfreeLiveAppId?: string;
  cashfreeLiveSecretKey?: string;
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
    testKeyId: { type: String, default: "", trim: true },
    testKeySecret: { type: String, default: "", trim: true },
    testWebhookSecret: { type: String, default: "", trim: true },
    liveKeyId: { type: String, default: "", trim: true },
    liveKeySecret: { type: String, default: "", trim: true },
    liveWebhookSecret: { type: String, default: "", trim: true },
    currency: { type: String, default: "INR", trim: true },
    isEnabled: { type: Boolean, default: true },
    cashfreeEnabled: { type: Boolean, default: false },
    cashfreeMode: { type: String, enum: ["test", "live"], default: "test" },
    cashfreeAppId: { type: String, default: "", trim: true },
    cashfreeSecretKey: { type: String, default: "", trim: true },
    cashfreeTestAppId: { type: String, default: "", trim: true },
    cashfreeTestSecretKey: { type: String, default: "", trim: true },
    cashfreeLiveAppId: { type: String, default: "", trim: true },
    cashfreeLiveSecretKey: { type: String, default: "", trim: true },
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

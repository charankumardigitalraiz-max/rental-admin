import mongoose, { Schema, Document } from "mongoose";

export interface UserWalletTransactionInterface extends Document {
  userId: mongoose.Types.ObjectId;
  entryType: "credit" | "debit";
  transactionType:
    | "referral_reward"
    | "booking_payment"
    | "cancellation_refund"
    | "recharge"
    | "adjustment";
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  description: string;
  referenceId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const userWalletTransactionSchema: Schema = new Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
      index: true,
    },
    entryType: {
      type: String,
      enum: ["credit", "debit"],
      required: true,
    },
    transactionType: {
      type: String,
      enum: [
        "referral_reward",
        "booking_payment",
        "cancellation_refund",
        "recharge",
        "adjustment",
      ],
      required: true,
    },
    amount: { type: Number, required: true, min: 0 },
    balanceBefore: { type: Number, required: true },
    balanceAfter: { type: Number, required: true },
    description: { type: String, default: "" },
    referenceId: { type: String, default: "" },
  },
  { timestamps: true }
);

userWalletTransactionSchema.index({ userId: 1, createdAt: -1 });

if (mongoose.models && mongoose.models.UserWalletTransaction) {
  delete (mongoose.models as any).UserWalletTransaction;
}

const UserWalletTransaction = mongoose.model<UserWalletTransactionInterface>(
  "UserWalletTransaction",
  userWalletTransactionSchema
);

export default UserWalletTransaction;

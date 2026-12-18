import mongoose, { Schema, Document } from "mongoose";

export const WITHDRAWAL_STATUSES = [
  "pending",
  "processing",
  "completed",
  "failed",
  "rejected",
] as const;

export type WithdrawalStatus = (typeof WITHDRAWAL_STATUSES)[number];

export interface DriverWithdrawalInterface extends Document {
  withdrawalId: string;
  driverId: mongoose.Types.ObjectId;
  amount: number;
  status: WithdrawalStatus;
  bankDetails: {
    bankName?: string;
    accountHolderName?: string;
    accountNumber?: string;
    ifscCode?: string;
    upiId?: string;
  };
  walletTransactionId?: mongoose.Types.ObjectId | null;
  refundTransactionId?: mongoose.Types.ObjectId | null;
  utrNumber?: string;
  remarks?: string;
  processedBy?: string;
  processedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const driverWithdrawalSchema: Schema = new Schema(
  {
    withdrawalId: {
      type: String,
      required: true,
      unique: true,
    },
    driverId: {
      type: Schema.Types.ObjectId,
      ref: "Driver",
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 1,
    },
    status: {
      type: String,
      enum: WITHDRAWAL_STATUSES,
      default: "pending",
      index: true,
    },
    bankDetails: {
      bankName: { type: String, default: "" },
      accountHolderName: { type: String, default: "" },
      accountNumber: { type: String, default: "" },
      ifscCode: { type: String, default: "" },
      upiId: { type: String, default: "" },
    },
    walletTransactionId: {
      type: Schema.Types.ObjectId,
      ref: "DriverWalletTransaction",
      default: null,
    },
    refundTransactionId: {
      type: Schema.Types.ObjectId,
      ref: "DriverWalletTransaction",
      default: null,
    },
    utrNumber: {
      type: String,
      default: "",
      trim: true,
    },
    remarks: {
      type: String,
      default: "",
      trim: true,
    },
    processedBy: {
      type: String,
      default: "",
    },
    processedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

driverWithdrawalSchema.index({ driverId: 1, createdAt: -1 });

if (mongoose.models && mongoose.models.DriverWithdrawal) {
  delete (mongoose.models as any).DriverWithdrawal;
}

const DriverWithdrawal = mongoose.model<DriverWithdrawalInterface>(
  "DriverWithdrawal",
  driverWithdrawalSchema
);

export default DriverWithdrawal;

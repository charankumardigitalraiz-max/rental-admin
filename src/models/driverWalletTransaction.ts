import mongoose, { Schema, Document } from "mongoose";

export const WALLET_TRANSACTION_TYPES = [
  "ride_earning",
  "commission",
  "wallet_recharge",
  "withdrawal",
  "refund",
  "penalty",
  "adjustment",
] as const;

export type WalletTransactionType = (typeof WALLET_TRANSACTION_TYPES)[number];
export type WalletEntryType = "credit" | "debit";

export interface DriverWalletTransactionInterface extends Document {
  driverId: mongoose.Types.ObjectId;
  entryType: WalletEntryType;
  transactionType: WalletTransactionType;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  bookingId?: mongoose.Types.ObjectId | null;
  bookingCode?: string;
  withdrawalId?: mongoose.Types.ObjectId | null;
  paymentMethod?: string;
  referenceId?: string;
  description: string;
  createdBy?: string;
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const driverWalletTransactionSchema: Schema = new Schema(
  {
    driverId: {
      type: Schema.Types.ObjectId,
      ref: "Driver",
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
      enum: WALLET_TRANSACTION_TYPES,
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    balanceBefore: {
      type: Number,
      required: true,
    },
    balanceAfter: {
      type: Number,
      required: true,
    },
    bookingId: {
      type: Schema.Types.ObjectId,
      ref: "DriverBooking",
      default: null,
    },
    bookingCode: {
      type: String,
      default: "",
      trim: true,
    },
    withdrawalId: {
      type: Schema.Types.ObjectId,
      ref: "DriverWithdrawal",
      default: null,
    },
    paymentMethod: {
      type: String,
      default: "",
      trim: true,
    },
    referenceId: {
      type: String,
      default: "",
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    createdBy: {
      type: String,
      default: "system",
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

driverWalletTransactionSchema.index({ driverId: 1, createdAt: -1 });
driverWalletTransactionSchema.index(
  { bookingId: 1, transactionType: 1 },
  {
    unique: true,
    partialFilterExpression: {
      bookingId: { $type: "objectId" },
      transactionType: { $in: ["ride_earning", "commission"] },
    },
  }
);

if (mongoose.models && mongoose.models.DriverWalletTransaction) {
  delete (mongoose.models as any).DriverWalletTransaction;
}

const DriverWalletTransaction = mongoose.model<DriverWalletTransactionInterface>(
  "DriverWalletTransaction",
  driverWalletTransactionSchema
);

export default DriverWalletTransaction;

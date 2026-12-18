import mongoose, { Schema, Document } from "mongoose";

export interface ReferralHistoryInterface extends Document {
  referrerId: mongoose.Types.ObjectId;
  referrerType: "user" | "driver";
  refereeId: mongoose.Types.ObjectId;
  refereeType: "user" | "driver";
  referralCode: string;
  status: "pending" | "completed";
  referrerReward: number;
  refereeReward: number;
  completedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const referralHistorySchema: Schema = new Schema(
  {
    referrerId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    referrerType: {
      type: String,
      enum: ["user", "driver"],
      required: true,
    },
    refereeId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    refereeType: {
      type: String,
      enum: ["user", "driver"],
      required: true,
    },
    referralCode: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["pending", "completed"],
      default: "pending",
      index: true,
    },
    referrerReward: {
      type: Number,
      default: 0,
    },
    refereeReward: {
      type: Number,
      default: 0,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

if (mongoose.models && mongoose.models.ReferralHistory) {
  delete (mongoose.models as any).ReferralHistory;
}

const ReferralHistory = mongoose.model<ReferralHistoryInterface>(
  "ReferralHistory",
  referralHistorySchema
);

export default ReferralHistory;

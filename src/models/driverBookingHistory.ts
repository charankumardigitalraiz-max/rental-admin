import mongoose, { Schema, Document } from "mongoose";

export interface DriverBookingHistoryInterface extends Document {
  driverId: mongoose.Types.ObjectId;
  bookingId: mongoose.Types.ObjectId;
  status: "accepted" | "rejected" | "timeout" | "withdrawn";
  offeredAt: Date;
  respondedAt: Date;
  rejectionReason: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const driverBookingHistorySchema: Schema = new Schema(
  {
    driverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Driver",
      required: true,
      index: true,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DriverBooking",
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["accepted", "rejected", "timeout", "withdrawn"],
      required: true,
      index: true,
    },
    offeredAt: {
      type: Date,
      default: Date.now,
    },
    respondedAt: {
      type: Date,
      default: Date.now,
    },
    rejectionReason: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

if (mongoose.models && mongoose.models.DriverBookingHistory) {
  delete (mongoose.models as any).DriverBookingHistory;
}

const DriverBookingHistory = mongoose.model<DriverBookingHistoryInterface>(
  "DriverBookingHistory",
  driverBookingHistorySchema
);

export default DriverBookingHistory;

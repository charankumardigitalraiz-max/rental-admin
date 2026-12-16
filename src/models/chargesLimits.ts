import mongoose, { Schema, Document } from "mongoose";

export interface ChargesLimitsInterface extends Document {
  userReferConfig: {
    referrerReward: number;
    refereeReward: number;
    requiredBookings: number;
  };
  driverReferConfig: {
    referrerReward: number;
    refereeReward: number;
    requiredTrips: number;
  };
  rejectionConfig: {
    rejectionLimit: number;
    deductionPercentage: number;
  };
  taxConfig: {
    driverBookingGstEnabled: boolean;
    driverBookingGstPercentage: number;
    valetParkingGstEnabled: boolean;
    valetParkingGstPercentage: number;
  };
  jobPostingConfig: {
    postingFee: number;
  };
  localStationRadiusKm: number;
  updatedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

const chargesLimitsSchema: Schema = new Schema(
  {
    userReferConfig: {
      referrerReward: { type: Number, default: 100 },
      refereeReward: { type: Number, default: 50 },
      requiredBookings: { type: Number, default: 1 },
    },
    driverReferConfig: {
      referrerReward: { type: Number, default: 500 },
      refereeReward: { type: Number, default: 250 },
      requiredTrips: { type: Number, default: 10 },
    },
    rejectionConfig: {
      rejectionLimit: { type: Number, default: 3 },
      deductionPercentage: { type: Number, default: 10 },
    },
    taxConfig: {
      driverBookingGstEnabled: { type: Boolean, default: true },
      driverBookingGstPercentage: { type: Number, default: 5 },
      valetParkingGstEnabled: { type: Boolean, default: true },
      valetParkingGstPercentage: { type: Number, default: 18 },
    },
    jobPostingConfig: {
      postingFee: { type: Number, default: 499, min: 0 },
    },
    localStationRadiusKm: { type: Number, default: 30, min: 1 },
    updatedBy: { type: String, default: "" },
  },
  { timestamps: true }
);

if (mongoose.models && mongoose.models.ChargesLimits) {
  delete (mongoose.models as any).ChargesLimits;
}

const ChargesLimits = mongoose.model<ChargesLimitsInterface>(
  "ChargesLimits",
  chargesLimitsSchema
);

export default ChargesLimits;

import mongoose, { Schema, Document } from "mongoose";

// -------------------------------------------------------------
// Sub-schemas for Local Pricing Structure
// -------------------------------------------------------------
const LocalTimePricingSchema = new Schema(
  {
    hours: { type: Number, required: false },
    timeRange: { type: String, required: false }, // e.g., "06:00-18:00"
    customerPrice: { type: Number, required: false, default: 0 },
    driverPrice: { type: Number, required: false, default: 0 },
    driverPayoutPercentage: { type: Number, required: false, default: 80 },
    chargeType: { type: String, required: false },
    distanceLimit: { type: Number, required: false, default: 0 },
    perSecondChargeEnabled: { type: Boolean, required: false, default: false },
    perSecondCharge: { type: Number, required: false, default: 0 },
  },
  { _id: false }
);

const ReturnVehicleOptionSchema = new Schema(
  {
    id: { type: String, required: false },
    name: { type: String, required: false },
    type: { type: String, required: false },
    price: { type: Number, required: false, default: 0 },
    description: { type: String, required: false },
    isActive: { type: Boolean, required: false, default: true },
  },
  { _id: false }
);

const LocalTripTypeSchema = new Schema(
  {
    morningHours: { type: LocalTimePricingSchema, required: false },
    nightHours: { type: LocalTimePricingSchema, required: false },
    returnVehicles: { type: [Schema.Types.Mixed], required: false, default: [] },
  },
  { _id: false }
);

// -------------------------------------------------------------
// Sub-schemas for Outstation Pricing Structure
// -------------------------------------------------------------
const OutstationTripTypeSchema = new Schema(
  {
    day: { type: Number, required: false },
    customerPrice: { type: Number, required: false, default: 0 },
    driverPrice: { type: Number, required: false, default: 0 },
    driverPayoutPercentage: { type: Number, required: false, default: 80 },
    note: { type: String, required: false, default: "" },
    discountPercentage: { type: Number, required: false, default: 0 },
    perSecondChargeEnabled: { type: Boolean, required: false, default: false },
    perSecondCharge: { type: Number, required: false, default: 0 },
    morningHours: { type: LocalTimePricingSchema, required: false },
    nightHours: { type: LocalTimePricingSchema, required: false },
    returnVehicles: { type: [Schema.Types.Mixed], required: false, default: [] },
  },
  { _id: false }
);

// -------------------------------------------------------------
// Sub-schema for Valet Parking Structure
// -------------------------------------------------------------
const PermanentJobTierSchema = new Schema(
  {
    id: { type: String, required: false },
    totalHours: { type: Number, required: true },
    monthlySalary: { type: Number, required: true },
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
    createdAt: { type: String, required: false },
  },
  { _id: false }
);

const ValetParkingSchema = new Schema(
  {
    person: { type: Number, required: false },
    hours: { type: Number, required: false },
    customerprice: { type: Number, required: false },
    driverprice: { type: Number, required: false },
    perSecondChargeEnabled: { type: Boolean, required: false, default: false },
    perSecondCharge: { type: Number, required: false, default: 0 },
  },
  { _id: false }
);

// -------------------------------------------------------------
// Main Interface and Schema
// -------------------------------------------------------------
export interface ReturnVehicleOption {
  id: string;
  name: string;
  type: string;
  price: number;
  description?: string;
  isActive: boolean;
}

export interface DriverPricingInterface extends Document {
  local?: {
    one_way?: {
      morningHours?: {
        hours?: number;
        timeRange?: string;
        customerPrice?: number;
        driverPrice?: number;
        driverPayoutPercentage?: number;
        chargeType?: string;
      };
      nightHours?: {
        hours?: number;
        timeRange?: string;
        customerPrice?: number;
        driverPrice?: number;
        driverPayoutPercentage?: number;
        chargeType?: string;
      };
      returnVehicles?: (string | ReturnVehicleOption)[];
    };
    round_trip?: {
      morningHours?: {
        hours?: number;
        timeRange?: string;
        customerPrice?: number;
        driverPrice?: number;
        driverPayoutPercentage?: number;
        chargeType?: string;
      };
      nightHours?: {
        hours?: number;
        timeRange?: string;
        customerPrice?: number;
        driverPrice?: number;
        driverPayoutPercentage?: number;
        chargeType?: string;
      };
    };
  };
  outstation?: {
    one_way?: {
      day?: number;
      customerPrice?: number;
      driverPrice?: number;
      driverPayoutPercentage?: number;
      note?: string;
      morningHours?: {
        hours?: number;
        timeRange?: string;
        customerPrice?: number;
        driverPrice?: number;
        driverPayoutPercentage?: number;
      };
      nightHours?: {
        hours?: number;
        timeRange?: string;
        customerPrice?: number;
        driverPrice?: number;
        driverPayoutPercentage?: number;
      };
      returnVehicles?: (string | ReturnVehicleOption)[];
    };
    round_trip?: {
      day?: number;
      customerPrice?: number;
      driverPrice?: number;
      driverPayoutPercentage?: number;
      note?: string;
      morningHours?: {
        hours?: number;
        timeRange?: string;
        customerPrice?: number;
        driverPrice?: number;
        driverPayoutPercentage?: number;
      };
      nightHours?: {
        hours?: number;
        timeRange?: string;
        customerPrice?: number;
        driverPrice?: number;
        driverPayoutPercentage?: number;
      };
    };
  };
  permanentJobs?: {
    id?: string;
    totalHours: number;
    monthlySalary: number;
    status: "Active" | "Inactive";
    createdAt?: string;
  }[];
  valletparking?: {
    person?: number;
    hours?: number;
    customerprice?: number;
    driverprice?: number;
  };
  createdAt?: Date;
  updatedAt?: Date;
}

const driverPricingSchema: Schema = new Schema(
  {
    local: {
      one_way: { type: LocalTripTypeSchema, required: false },
      round_trip: { type: LocalTripTypeSchema, required: false },
    },

    outstation: {
      one_way: { type: OutstationTripTypeSchema, required: false },
      round_trip: { type: OutstationTripTypeSchema, required: false },
    },

    permanentJobs: {
      type: [PermanentJobTierSchema],
      default: [],
    },

    valletparking: {
      type: ValetParkingSchema,
      required: false,
    },
  },
  {
    timestamps: true,
  }
);

if (mongoose.models && mongoose.models.DriverPricing) {
  delete (mongoose.models as any).DriverPricing;
}

const DriverPricing =
  mongoose.model<DriverPricingInterface>("DriverPricing", driverPricingSchema);

export default DriverPricing;

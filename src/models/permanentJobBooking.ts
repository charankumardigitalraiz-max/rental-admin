import mongoose, { Schema, Document } from "mongoose";

export interface PermanentJobBookingInterface extends Document {
  bookingId: string;
  userId: mongoose.Types.ObjectId;
  tierId: string; // e.g. "PJT-3"
  totalHours: number; // e.g. 8, 9, 10
  monthlySalary: number; // monthly salary payable (₹)

  // Job & Shift requirements
  startDate: Date;
  shiftTiming?: string; // e.g. "09:00 - 17:00"
  vehicleType?: string; // e.g. "sedan", "suv", "luxury", "manual", "automatic"
  transmission?: string; // "manual" | "automatic"
  vehicleNumber?: string;

  // Work Location
  workLocation: {
    address: string;
    city?: string;
    location?: {
      type: string;
      coordinates: number[]; // [lng, lat]
    };
  };

  // User / Contact details
  contactPerson?: string;
  contactPhone?: string;
  specialInstructions?: string;

  // Payment Details (e.g. advance or booking fee via Razorpay)
  paymentAmount: number;
  paymentMethod: string;
  paymentStatus: "pending" | "paid" | "failed";
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;

  // Fulfillment / Driver assignment
  assignedDriverId?: mongoose.Types.ObjectId | null;
  assignedAt?: Date | null;
  startOtp?: string;

  // Lifecycle status
  bookingStatus: "pending" | "assigned" | "active" | "completed" | "cancelled";
  cancelledBy?: "user" | "admin" | null;
  cancellationReason?: string;
  cancelledAt?: Date | null;

  adminNotes?: string;

  createdAt: Date;
  updatedAt: Date;
}

const permanentJobBookingSchema: Schema = new Schema(
  {
    bookingId: {
      type: String,
      unique: true,
      required: true,
      default: function () {
        return "PJB-" + Math.floor(100000 + Math.random() * 900000);
      },
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: [true, "Customer/User ID is required"],
      index: true,
    },

    tierId: {
      type: String,
      default: "",
    },

    totalHours: {
      type: Number,
      required: [true, "Total daily duty hours is required"],
      min: [1, "Total hours must be at least 1"],
      max: [24, "Total hours cannot exceed 24"],
    },

    monthlySalary: {
      type: Number,
      required: [true, "Monthly salary is required"],
      min: [0, "Monthly salary cannot be negative"],
    },

    startDate: {
      type: Date,
      required: [true, "Job start date is required"],
    },

    shiftTiming: {
      type: String,
      default: "09:00 - 18:00",
      trim: true,
    },

    vehicleType: {
      type: String,
      default: "sedan",
    },

    transmission: {
      type: String,
      enum: ["manual", "automatic", "any"],
      default: "manual",
    },

    vehicleNumber: {
      type: String,
      default: "",
    },

    workLocation: {
      address: {
        type: String,
        required: [true, "Work location address is required"],
        trim: true,
      },
      city: {
        type: String,
        default: "",
        trim: true,
      },
      location: {
        type: {
          type: String,
          enum: ["Point"],
          default: "Point",
        },
        coordinates: {
          type: [Number],
          default: [0, 0],
        },
      },
    },

    contactPerson: {
      type: String,
      default: "",
      trim: true,
    },

    contactPhone: {
      type: String,
      default: "",
      trim: true,
    },

    specialInstructions: {
      type: String,
      default: "",
      trim: true,
    },

    // Payment details
    paymentAmount: {
      type: Number,
      default: 0,
    },

    paymentMethod: {
      type: String,
      default: "razorpay",
    },

    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed"],
      default: "pending",
      index: true,
    },

    razorpayOrderId: {
      type: String,
      default: null,
      trim: true,
    },

    razorpayPaymentId: {
      type: String,
      default: null,
      trim: true,
    },

    razorpaySignature: {
      type: String,
      default: null,
      trim: true,
    },

    // Driver fulfillment
    assignedDriverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Driver",
      default: null,
      index: true,
    },

    assignedAt: {
      type: Date,
      default: null,
    },

    startOtp: {
      type: String,
      default: function () {
        return Math.floor(1000 + Math.random() * 9000).toString();
      },
    },

    bookingStatus: {
      type: String,
      enum: ["pending", "assigned", "active", "completed", "cancelled"],
      default: "pending",
      index: true,
    },

    cancelledBy: {
      type: String,
      enum: ["user", "admin", null],
      default: null,
    },

    cancellationReason: {
      type: String,
      default: "",
    },

    cancelledAt: {
      type: Date,
      default: null,
    },

    adminNotes: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

permanentJobBookingSchema.index({ "workLocation.location": "2dsphere" });

if (mongoose.models && mongoose.models.PermanentJobBooking) {
  delete (mongoose.models as any).PermanentJobBooking;
}

const PermanentJobBooking = mongoose.model<PermanentJobBookingInterface>(
  "PermanentJobBooking",
  permanentJobBookingSchema
);

export default PermanentJobBooking;


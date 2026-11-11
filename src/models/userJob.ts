import mongoose, { Schema, Document } from "mongoose";

export interface UserJobInterface extends Document {
  jobId: string;
  userId: mongoose.Types.ObjectId;
  title: string;
  monthlySalary: number;
  hours?: number;
  joiningDate: Date;
  description: string;
  
  // Payment Details (Razorpay)
  paymentAmount: number;
  paymentMethod: string;
  paymentStatus: "pending" | "paid" | "failed";
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;

  // Validity Period (1 month validity)
  validFrom: Date;
  validUntil: Date;
  status: "active" | "expired" | "closed" | "assigned";

  // Assigned Driver (when accepted)
  driverId?: mongoose.Types.ObjectId | null;
  assignedAt?: Date | null;

  // Multi-driver rejection tracking: if driver A rejects, driver A doesn't see it, but other drivers still see it
  rejectedDrivers?: {
    driverId: mongoose.Types.ObjectId;
    reason?: string;
    rejectTime?: Date;
  }[];

  // Additional optional metadata
  location?: string;
  jobType?: string; // full_time, part_time, contract
  contactPhone?: string;

  createdAt: Date;
  updatedAt: Date;
}

const userJobSchema: Schema = new Schema(
  {
    jobId: {
      type: String,
      unique: true,
      required: true,
      default: function () {
        return "JOB-" + Math.floor(100000 + Math.random() * 900000);
      },
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
      index: true,
    },

    title: {
      type: String,
      required: [true, "Job title is required"],
      trim: true,
    },

    monthlySalary: {
      type: Number,
      required: [true, "Monthly salary is required"],
      min: [0, "Monthly salary cannot be negative"],
    },

    hours: {
      type: Number,
      default: 0,
      min: [0, "Hours cannot be negative"],
    },

    joiningDate: {
      type: Date,
      required: [true, "Joining date is required"],
    },

    description: {
      type: String,
      required: [true, "Job description is required"],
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

    // 1 month validity
    validFrom: {
      type: Date,
      default: Date.now,
    },

    validUntil: {
      type: Date,
      required: true,
      default: function () {
        const d = new Date();
        d.setMonth(d.getMonth() + 1);
        return d;
      },
      index: true,
    },

    status: {
      type: String,
      enum: ["active", "expired", "closed", "assigned"],
      default: "active",
      index: true,
    },

    // Assigned driver once accepted
    driverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Driver",
      default: null,
      index: true,
    },

    assignedAt: {
      type: Date,
      default: null,
    },

    // Multi-driver rejection tracking
    rejectedDrivers: [
      {
        driverId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Driver",
          required: true,
        },
        reason: {
          type: String,
          default: "Driver declined job",
        },
        rejectTime: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    location: {
      type: String,
      default: "",
    },

    jobType: {
      type: String,
      default: "full_time",
    },

    contactPhone: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// Virtual for checking if validity has expired
userJobSchema.virtual("isExpired").get(function (this: any) {
  return new Date() > new Date(this.validUntil);
});

// Auto-sync status based on validUntil before saving
userJobSchema.pre("save", function (this: any) {
  if (this.status !== "assigned" && this.status !== "closed" && this.validUntil && new Date() > new Date(this.validUntil)) {
    this.status = "expired";
  }
});

if (mongoose.models && mongoose.models.UserJob) {
  delete (mongoose.models as any).UserJob;
}

const UserJob = mongoose.model<UserJobInterface>("UserJob", userJobSchema);

export default UserJob;

import mongoose, { Schema, Document } from "mongoose";

export interface DriverBookingInterface extends Document {
    bookingId: string;
    
    // Booking Category Type: "user" | "driver" (or "driver_to_driver")
    bookingType: "user" | "driver";
    isDriverToDriver?: boolean;

    // Customer / User who booked (required if bookingType is "user")
    userId?: mongoose.Types.ObjectId | null;

    // Source Driver who initiated the booking/handoff (present if bookingType is "driver")
    sourceDriverId?: mongoose.Types.ObjectId | null;

    // Assigned fulfilling driver who accepts/undertakes the ride
    driverId?: mongoose.Types.ObjectId | null;

    // Optional reference to original customer driver booking if this is a delegated ride
    driverBookingId?: mongoose.Types.ObjectId | null;

    bookingMode: string;
    serviceType: string;
    tripType: string;

    scheduledStartTime: Date;

    durationHours?: number | null;
    durationDays?: number | null;
    returnDate?: Date | null;
    returnVehicle?: string | null;
    driverReturnOption?: string[];

    pickupLocation?: {
        address?: string;
        location?: {
            type: string;
            coordinates: number[];
        };
    };

    dropLocation?: {
        address?: string;
        location?: {
            type: string;
            coordinates: number[];
        };
    };

    stopovers?: {
        address?: string;
        location?: {
            type?: string;
            coordinates?: number[];
        };
    }[];

    vehicleType: string;
    transmission: string;
    vehicleOwnership: string;
    vehicleId?: mongoose.Types.ObjectId | null;
    vehicleNumber?: string;

    numberOfPassengers: number;

    estimatedDistance?: number;
    actualDistance?: number;
    estimatedDuration?: number;

    timings?: {
        driverAssignedAt?: Date | null;
        driverArrivedAt?: Date | null;
        tripStartedAt?: Date | null;
        tripCompletedAt?: Date | null;
    };
    driverAssignedAt?: Date | null;
    driverArrivedAt?: Date | null;
    tripStartedAt?: Date | null;
    tripCompletedAt?: Date | null;
    startOtp?: string;
    startTripPhoto?: string | null;
    startTripPhotoTime?: Date | string | null;
    endTripPhoto?: string | null;
    endTripPhotoTime?: Date | string | null;

    pricingId?: mongoose.Types.ObjectId | null;
    baseAmount?: number;
    extraKmAmount?: number;
    driverAllowance?: number;
    driverFee?: number;
    platformFee?: number;
    taxAmount?: number;
    discountAmount?: number;
    totalAmount?: number;

    paymentMethod?: string;
    paymentStatus?: string;
    paymentId?: string;

    bookingStatus?: string;

    isUserRated?: boolean;
    isDriverRated?: boolean;

    cancelledBy?: string | null;
    cancellationReason?: string;
    cancelledAt?: Date | null;

    rejectedDrivers?: {
        _id?: mongoose.Types.ObjectId | string;
        id?: string;
        driverId: mongoose.Types.ObjectId;
        reason?: string;
        rejectTime?: Date;
    }[];

    userNotes?: string;
    driverNotes?: string;
    adminNotes?: string;
    packageNote?: string;

    createdAt: Date;
    updatedAt: Date;
}

const driverBookingSchema: Schema = new Schema(
    {
        bookingId: {
            type: String,
            unique: true,
            required: true,
            default: function (this: any) {
                const prefix = this?.bookingType === "driver" || this?.isDriverToDriver ? "D2D-" : "BKG-";
                return prefix + Math.floor(100000 + Math.random() * 900000);
            }
        },

        // Single Discriminator Field: "user" (customer booking) or "driver" (driver-to-driver handoff)
        bookingType: {
            type: String,
            enum: ["user", "driver"],
            default: "user",
            index: true
        },

        isDriverToDriver: {
            type: Boolean,
            default: function (this: any) {
                return this?.bookingType === "driver";
            },
            index: true
        },

        // Customer (required for user bookings)
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Customer",
            required: function (this: any) {
                return this.bookingType === "user" && !this.isDriverToDriver;
            },
            default: null,
            index: true
        },

        // Source Driver (present for driver bookings)
        sourceDriverId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Driver",
            default: null,
            index: true
        },

        // Assigned Fulfilling Driver
        driverId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Driver",
            default: null,
            index: true
        },

        // Optional linked original booking
        driverBookingId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "DriverBooking",
            default: null,
            index: true
        },

        bookingMode: {
            type: String,
            enum: ["now", "scheduled"],
            default: "scheduled"
        },

        serviceType: {
            type: String,
            enum: ["local", "outstation"],
            required: true,
            index: true
        },

        tripType: {
            type: String,
            enum: ["one_way", "round_trip"],
            required: true
        },

        returnVehicle: {
            type: String,
            default: null
        },

        driverReturnOption: {
            type: [String],
            default: []
        },

        scheduledStartTime: {
            type: Date,
            required: true,
            index: true
        },

        durationHours: {
            type: Number,
            required: function (this: any) {
                return this.serviceType === "local";
            }
        },

        durationDays: {
            type: Number,
            required: function (this: any) {
                return this.serviceType === "outstation";
            }
        },

        returnDate: {
            type: Date,
            default: null
        },

        pickupLocation: {
            address: {
                type: String,
                default: ""
            },
            location: {
                type: {
                    type: String,
                    enum: ["Point"],
                    default: "Point"
                },
                coordinates: {
                    type: [Number],
                    required: true
                }
            }
        },

        dropLocation: {
            address: {
                type: String,
                default: ""
            },
            location: {
                type: {
                    type: String,
                    enum: ["Point"],
                    default: "Point"
                },
                coordinates: {
                    type: [Number],
                    default: [0, 0]
                }
            }
        },

        stopovers: {
            type: [
                {
                    address: { type: String, default: "" },
                    location: {
                        type: {
                            type: String,
                            enum: ["Point"],
                            default: "Point"
                        },
                        coordinates: {
                            type: [Number],
                            default: undefined
                        }
                    }
                }
            ],
            default: []
        },

        vehicleType: {
            type: String,
            enum: ["hatchback", "sedan", "suv", "luxury"],
            default: "sedan"
        },

        transmission: {
            type: String,
            enum: ["manual", "automatic"],
            default: "manual"
        },

        vehicleOwnership: {
            type: String,
            enum: ["own", "rented", "company", "customer"],
            default: "customer"
        },

        vehicleId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Car",
            default: null
        },

        vehicleNumber: {
            type: String,
            default: ""
        },

        numberOfPassengers: {
            type: Number,
            default: 1
        },

        estimatedDistance: {
            type: Number,
            default: 0
        },

        actualDistance: {
            type: Number,
            default: 0
        },

        estimatedDuration: {
            type: Number,
            default: 0
        },

        timings: {
            driverAssignedAt: { type: Date, default: null },
            driverArrivedAt: { type: Date, default: null },
            tripStartedAt: { type: Date, default: null },
            tripCompletedAt: { type: Date, default: null },
        },

        driverAssignedAt: {
            type: Date,
            default: null
        },

        driverArrivedAt: {
            type: Date,
            default: null
        },

        tripStartedAt: {
            type: Date,
            default: null
        },

        tripCompletedAt: {
            type: Date,
            default: null
        },

        startOtp: {
            type: String,
            default: function () {
                return Math.floor(1000 + Math.random() * 9000).toString();
            }
        },

        startTripPhoto: {
            type: String,
            default: null
        },

        startTripPhotoTime: {
            type: Date,
            default: null
        },

        endTripPhoto: {
            type: String,
            default: null
        },

        endTripPhotoTime: {
            type: Date,
            default: null
        },

        pricingId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "DriverPricing",
            default: null
        },

        baseAmount: {
            type: Number,
            default: 0
        },

        extraKmAmount: {
            type: Number,
            default: 0
        },

        driverAllowance: {
            type: Number,
            default: 0
        },

        driverFee: {
            type: Number,
            default: 0
        },

        platformFee: {
            type: Number,
            default: 0
        },

        taxAmount: {
            type: Number,
            default: 0
        },

        discountAmount: {
            type: Number,
            default: 0
        },

        totalAmount: {
            type: Number,
            default: 0
        },

        paymentMethod: {
            type: String,
            enum: ["cash", "online", "wallet", "upi", "card", "net_banking", "pending"],
            default: "cash"
        },

        paymentStatus: {
            type: String,
            enum: ["pending", "completed", "failed", "refunded", "partially_refunded"],
            default: "pending",
            index: true
        },

        paymentId: {
            type: String,
            default: null
        },

        bookingStatus: {
            type: String,
            enum: [
                "pending",
                "confirmed",
                "driver_assigned",
                "driver_arriving",
                "driver_arrived",
                "trip_started",
                "trip_completed",
                "cancelled",
                "rejected",
                "expired"
            ],
            default: "pending",
            index: true
        },

        isUserRated: {
            type: Boolean,
            default: false
        },

        isDriverRated: {
            type: Boolean,
            default: false
        },

        cancelledBy: {
            type: String,
            enum: [
                "user",
                "driver",
                "admin",
                null
            ],
            default: null
        },

        cancellationReason: {
            type: String,
            default: ""
        },

        cancelledAt: {
            type: Date,
            default: null
        },

        rejectedDrivers: [
            {
                driverId: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "Driver",
                    required: true,
                },
                reason: {
                    type: String,
                    default: "Driver declined the ride",
                },
                rejectTime: {
                    type: Date,
                    default: Date.now,
                },
            }
        ],

        userNotes: {
            type: String,
            default: ""
        },

        driverNotes: {
            type: String,
            default: ""
        },

        adminNotes: {
            type: String,
            default: ""
        },

        packageNote: {
            type: String,
            default: ""
        }
    },
    {
        timestamps: true
    }
);

driverBookingSchema.index({ "pickupLocation.location": "2dsphere" });

// Automatically sync isDriverToDriver from bookingType before save
driverBookingSchema.pre("save", function (this: any) {
    if (this.bookingType === "driver") {
        this.isDriverToDriver = true;
    } else if (this.bookingType === "user") {
        this.isDriverToDriver = false;
    }
});

if (mongoose.models && mongoose.models.DriverBooking) {
    delete (mongoose.models as any).DriverBooking;
}

const DriverBooking = mongoose.model<DriverBookingInterface>("DriverBooking", driverBookingSchema);

export default DriverBooking;

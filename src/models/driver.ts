import mongoose, { Schema, Document } from "mongoose";

export interface DriverInterface extends Document {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone: string;
    dateOfBirth?: string;
    address?: string;
    driverId: string;
    licenseNumber?: string;
    pancardNumber?: string;
    pancard?: string;
    aadhaarNumber?: string;
    aadhaarCardFront?: string;
    aadhaarCardBack?: string;
    drivingLicense?: string;
    passportId?: string;
    passport?: string;
    bankName?: string;
    accountHolderName?: string;
    accountNumber?: string;
    profileImage?: string;
    selfie?: string;
    ifscCode?: string;
    upiId?: string;
    passbookImage?: string;
    status: string;
    isOnline?: boolean;
    isVerified?: boolean;
    isOtpVerified?: boolean;
    isRegistered?: boolean;
    walletBalance?: number;
    fcmToken?: string;
    referredBy?: mongoose.Types.ObjectId | null;
    referralCount?: number;
    referralEarnings?: number;
    rating?: number;
    vehicleType?: string;
    vehiclePlate?: string;
    vehicleDetails?: {
        vehicleModel?: string;
        vehicleType?: string;
        registrationNumber?: string;
        plateNumber?: string;
    };
    createdAt: Date;
    updatedAt: Date;
}

const driverSchema: Schema = new Schema(
    {
        firstName: { type: String, default: "" },
        lastName: { type: String, default: "" },
        email: { type: String },
        phone: { type: String, required: true },
        dateOfBirth: { type: String, default: "" },
        address: { type: String },
        driverId: { type: String, required: true, unique: true },
        licenseNumber: { type: String },
        pancardNumber: { type: String },
        pancard: { type: String },
        aadhaarNumber: { type: String },
        aadhaarCardFront: { type: String },
        aadhaarCardBack: { type: String },
        drivingLicense: { type: String },
        selfie: { type: String },
        passportId: { type: String },
        passport: { type: String },
        bankName: { type: String },
        accountHolderName: { type: String },
        accountNumber: { type: String },
        ifscCode: { type: String },
        upiId: { type: String },
        passbookImage: { type: String },
        status: { type: String, default: "pending" },
        isOnline: { type: Boolean, default: false },
        isVerified: { type: Boolean, default: false },
        isOtpVerified: { type: Boolean, default: false },
        isRegistered: { type: Boolean, default: true },
        walletBalance: { type: Number, default: 0 },
        fcmToken: { type: String },
        referredBy: { type: mongoose.Schema.Types.ObjectId, ref: "Driver", default: null },
        referralCount: { type: Number, default: 0 },
        referralEarnings: { type: Number, default: 0 },
    },
    {
        timestamps: true,
        strict: true,
    }
);

// Delete old model from cache if exists so schema changes (isVerified) apply in hot reload
if (mongoose.models && mongoose.models.Driver) {
    delete (mongoose.models as any).Driver;
}

driverSchema.index(
    { email: 1 },
    { unique: true, partialFilterExpression: { email: { $type: "string" } } }
);
driverSchema.index(
    { licenseNumber: 1 },
    { unique: true, partialFilterExpression: { licenseNumber: { $type: "string" } } }
);

const Driver = mongoose.model<DriverInterface>("Driver", driverSchema);
export default Driver;

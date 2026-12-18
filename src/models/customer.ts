import mongoose, { Schema, Document } from "mongoose";

export interface CustomerInterface extends Document {
    firstName: string;
    lastName: string;
    custId: string;
    email: string;
    phone: string;
    address?: string;
    status: boolean;
    fcmToken?: string;
    referredBy?: mongoose.Types.ObjectId | null;
    referralCount?: number;
    referralEarnings?: number;
    walletBalance?: number;
    createdAt: Date;
    updatedAt: Date;
}

const customerSchema: Schema = new Schema(
    {
        firstName: { type: String, required: true },
        lastName: { type: String, required: true },
        custId: { type: String, required: true, unique: true },
        email: { type: String, required: true, unique: true },
        phone: { type: String, required: true },
        address: { type: String },
        status: { type: Boolean, default: true },
        fcmToken: { type: String },
        referredBy: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", default: null },
        referralCount: { type: Number, default: 0 },
        referralEarnings: { type: Number, default: 0 },
        walletBalance: { type: Number, default: 0 },
    },
    {
        timestamps: true,
    }
);

const Customer = mongoose.models.Customer || mongoose.model<CustomerInterface>("Customer", customerSchema);

// Register User alias to prevent "Schema hasn't been registered for model User" errors
if (!mongoose.models.User) {
    mongoose.model("User", customerSchema);
}

export default Customer;

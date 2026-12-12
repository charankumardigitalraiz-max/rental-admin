import mongoose, { Schema, Document } from "mongoose";

export interface AdminLoginDevice {
    deviceId: string;
    deviceName: string;
    browser?: string;
    os?: string;
    ipAddress?: string;
    userAgent?: string;
    loggedInAt: Date;
    lastActiveAt: Date;
    isActive: boolean;
}

export interface AdminInterface extends Document {
    name: string;
    username: string;
    email: string;
    phone?: string;
    avatar?: string;
    role: string;
    password?: string;
    status: boolean;
    loginDeviceLimit?: number;
    deviceLimitMode?: "kick_oldest" | "block_new";
    loginDevices?: AdminLoginDevice[];
    lastLogin?: Date;
    fcmToken?: string;
    createdAt: Date;
    updatedAt: Date;
}

const adminSchema: Schema = new Schema(
    {
        name: { type: String, required: true },
        username: { type: String, unique: true },
        email: { type: String, unique: true, required: true },
        phone: { type: String, default: "" },
        avatar: { type: String, default: "" },
        role: { type: String, default: "Operations Admin" },
        password: { type: String },
        status: { type: Boolean, default: true },
        loginDeviceLimit: { type: Number, default: 1, min: 1 },
        deviceLimitMode: { type: String, enum: ["kick_oldest", "block_new"], default: "kick_oldest" },
        loginDevices: [
            {
                deviceId: { type: String, required: true },
                deviceName: { type: String, default: "Unknown Device" },
                browser: { type: String, default: "" },
                os: { type: String, default: "" },
                ipAddress: { type: String, default: "" },
                userAgent: { type: String, default: "" },
                loggedInAt: { type: Date, default: Date.now },
                lastActiveAt: { type: Date, default: Date.now },
                isActive: { type: Boolean, default: true },
            },
        ],
        lastLogin: { type: Date },
        fcmToken: { type: String },
    },
    {
        timestamps: true,
    }
);

if (mongoose.models && mongoose.models.Admin) {
    delete (mongoose.models as any).Admin;
}

const Admin = mongoose.model<AdminInterface>('Admin', adminSchema);
export default Admin;
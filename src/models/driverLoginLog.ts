import mongoose, { Schema, Document } from "mongoose";

export interface DriverLoginLogInterface extends Document {
    driverId: mongoose.Types.ObjectId;
    image?: string;
    date?: string;
    time?: string;
    loginTime: Date;
    createdAt: Date;
    updatedAt: Date;
}

const driverLoginLogSchema: Schema = new Schema(
    {
        driverId: {
            type: Schema.Types.ObjectId,
            ref: "Driver",
            required: true,
            index: true,
        },
        image: {
            type: String,
            default: "",
        },
        date: {
            type: String,
            default: () => new Date().toISOString().split("T")[0],
        },
        time: {
            type: String,
            default: () =>
                new Date().toLocaleTimeString("en-US", {
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: true,
                }),
        },
        loginTime: {
            type: Date,
            default: Date.now,
            index: true,
        },
    },
    {
        timestamps: true,
        strict: true,
    }
);

// Delete old model from cache if exists so schema changes apply in hot reload
if (mongoose.models && mongoose.models.DriverLoginLog) {
    delete (mongoose.models as any).DriverLoginLog;
}

const DriverLoginLog = mongoose.model<DriverLoginLogInterface>(
    "DriverLoginLog",
    driverLoginLogSchema
);

export default DriverLoginLog;

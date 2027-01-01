import mongoose, { Schema, Document } from "mongoose";

export interface ApiLogInterface extends Document {
  method: string;
  path: string;
  statusCode: number;
  durationMs: number;
  ip: string;
  userAgent: string;
  actorType: "admin" | "driver" | "user" | "guest";
  actorId?: string;
  errorMessage?: string;
  createdAt: Date;
}

const apiLogSchema: Schema = new Schema(
  {
    method: { type: String, required: true, uppercase: true, trim: true },
    path: { type: String, required: true, trim: true },
    statusCode: { type: Number, required: true, default: 200 },
    durationMs: { type: Number, default: 0 },
    ip: { type: String, default: "" },
    userAgent: { type: String, default: "" },
    actorType: {
      type: String,
      enum: ["admin", "driver", "user", "guest"],
      default: "guest",
    },
    actorId: { type: String, default: "" },
    errorMessage: { type: String, default: "" },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Auto-expire logs after 14 days
apiLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 14 * 24 * 60 * 60 });

if (mongoose.models && mongoose.models.ApiLog) {
  delete (mongoose.models as any).ApiLog;
}

const ApiLog = mongoose.model<ApiLogInterface>("ApiLog", apiLogSchema);
export default ApiLog;

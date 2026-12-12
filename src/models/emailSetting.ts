import mongoose, { Schema, Document } from "mongoose";

export interface EmailSettingInterface extends Document {
  smtpHost: string;
  smtpPort: number;
  encryption: "tls" | "ssl" | "none";
  smtpUser: string;
  smtpPassword: string;
  fromName: string;
  fromEmail: string;
  googleMapKey?: string;
  isEnabled: boolean;
  updatedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

const emailSettingSchema: Schema = new Schema(
  {
    smtpHost: { type: String, default: "", trim: true },
    smtpPort: { type: Number, default: 587 },
    encryption: { type: String, enum: ["tls", "ssl", "none"], default: "tls" },
    smtpUser: { type: String, default: "", trim: true },
    smtpPassword: { type: String, default: "" },
    fromName: { type: String, default: "DrivePulse", trim: true },
    fromEmail: { type: String, default: "", trim: true },
    googleMapKey: { type: String, default: "", trim: true },
    isEnabled: { type: Boolean, default: true },
    updatedBy: { type: String, default: "" },
  },
  { timestamps: true }
);

if (mongoose.models && mongoose.models.EmailSetting) {
  delete (mongoose.models as any).EmailSetting;
}

const EmailSetting = mongoose.model<EmailSettingInterface>(
  "EmailSetting",
  emailSettingSchema
);

export default EmailSetting;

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
  emailOtpEnabled?: boolean;
  smsEnabled?: boolean;
  otpGenerate?: boolean;
  dummyOtp?: string;
  smsUsername?: string;
  smsApiKey?: string;
  smsSenderId?: string;
  smsTemplateId?: string;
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
    fromName: { type: String, default: "DRIVONIX", trim: true },
    fromEmail: { type: String, default: "", trim: true },
    googleMapKey: { type: String, default: "", trim: true },
    isEnabled: { type: Boolean, default: true },
    emailOtpEnabled: { type: Boolean, default: false },
    smsEnabled: { type: Boolean, default: true },
    otpGenerate: { type: Boolean, default: true },
    dummyOtp: { type: String, default: "1234", trim: true },
    smsUsername: { type: String, default: "DRIVONIX", trim: true },
    smsApiKey: { type: String, default: "a367d2ed8da1cd7b054e", trim: true },
    smsSenderId: { type: String, default: "DRIVNX", trim: true },
    smsTemplateId: { type: String, default: "1777179863227996046", trim: true },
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

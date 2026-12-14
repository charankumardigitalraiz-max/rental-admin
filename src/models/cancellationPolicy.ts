import mongoose, { Schema, Document } from "mongoose";

export interface CancellationPolicyInterface extends Document {
  customerConfig: {
    freeCancelWindowMinutes: number;
    feeAfterAssigned: number;
    feeAfterArrived: number;
    outstationCancelFee: number;
    driverSharePercent: number;
    maxCancelFeeCap: number;
  };
  driverConfig: {
    gracePeriodMinutes: number;
    penaltyAfterAccept: number;
    penaltyAfterArrive: number;
    weeklyFreeCancels: number;
    customerCreditAmount: number;
  };
  waitingConfig: {
    freeWaitTimeMinutes: number;
    chargePerMinute: number;
    autoCancelTimeoutMinutes: number;
  };
  updatedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

const cancellationPolicySchema: Schema = new Schema(
  {
    customerConfig: {
      freeCancelWindowMinutes: { type: Number, default: 5 },
      feeAfterAssigned: { type: Number, default: 50 },
      feeAfterArrived: { type: Number, default: 100 },
      outstationCancelFee: { type: Number, default: 250 },
      driverSharePercent: { type: Number, default: 75 },
      maxCancelFeeCap: { type: Number, default: 500 },
    },
    driverConfig: {
      gracePeriodMinutes: { type: Number, default: 2 },
      penaltyAfterAccept: { type: Number, default: 75 },
      penaltyAfterArrive: { type: Number, default: 150 },
      weeklyFreeCancels: { type: Number, default: 2 },
      customerCreditAmount: { type: Number, default: 50 },
    },
    waitingConfig: {
      freeWaitTimeMinutes: { type: Number, default: 10 },
      chargePerMinute: { type: Number, default: 3 },
      autoCancelTimeoutMinutes: { type: Number, default: 20 },
    },
    updatedBy: { type: String, default: "" },
  },
  { timestamps: true }
);

if (mongoose.models && mongoose.models.CancellationPolicy) {
  delete (mongoose.models as any).CancellationPolicy;
}

const CancellationPolicy = mongoose.model<CancellationPolicyInterface>(
  "CancellationPolicy",
  cancellationPolicySchema
);

export default CancellationPolicy;


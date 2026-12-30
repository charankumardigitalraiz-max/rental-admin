import mongoose from "mongoose";
import Customer from "@/models/customer";
import Driver from "@/models/driver";
import DriverBooking from "@/models/driverBooking";
import ChargesLimits from "@/models/chargesLimits";
import ReferralHistory from "@/models/referralHistory";
import UserWalletTransaction from "@/models/userWalletTransaction";

export function generateReferralCode(prefix: "USR" | "DRV"): string {
  const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `${prefix}-${rand}`;
}

/**
 * Links a newly registered user or driver to a referrer using referralCode
 * and creates a pending ReferralHistory entry.
 */
export async function applyReferralCode(
  refereeId: string | mongoose.Types.ObjectId,
  refereeType: "user" | "driver",
  referralCode: string
) {
  const code = String(referralCode || "").trim().toUpperCase();
  if (!code) return null;

  const Model: any = refereeType === "user" ? Customer : Driver;
  const codeField = refereeType === "user" ? "custId" : "driverId";
  const referrer: any = await Model.findOne({ [codeField]: code }).lean();
  if (!referrer || String(referrer._id) === String(refereeId)) {
    return null;
  }

  const existing = await ReferralHistory.findOne({
    refereeId: new mongoose.Types.ObjectId(refereeId),
    refereeType,
  }).lean();
  if (existing) return existing;

  await Model.findByIdAndUpdate(refereeId, {
    $set: { referredBy: referrer._id },
  });

  return await ReferralHistory.create({
    referrerId: referrer._id,
    referrerType: refereeType,
    refereeId: new mongoose.Types.ObjectId(refereeId),
    refereeType,
    referralCode: code,
    status: "pending",
    referrerReward: 0,
    refereeReward: 0,
  });
}

/**
 * Checks if a referred user/driver has reached requiredBookings / requiredTrips
 * and credits rewards + updates referralCount & referralEarnings.
 */
export async function processReferralReward(
  refereeId: string | mongoose.Types.ObjectId | null | undefined,
  refereeType: "user" | "driver"
) {
  if (!refereeId) return;
  const refObjId = new mongoose.Types.ObjectId(refereeId);

  const pendingRecord = await ReferralHistory.findOne({
    refereeId: refObjId,
    refereeType,
    status: "pending",
  });
  if (!pendingRecord) return;

  const chargesLimits: any = await ChargesLimits.findOne().sort({ updatedAt: -1 }).lean();

  if (refereeType === "user") {
    const cfg = chargesLimits?.userReferConfig || {
      referrerReward: 100,
      refereeReward: 50,
      requiredBookings: 1,
    };
    const completedCount = await DriverBooking.countDocuments({
      userId: refObjId,
      bookingStatus: "trip_completed",
    });
    if (completedCount < (Number(cfg.requiredBookings) || 1)) return;

    const referrerReward = Number(cfg.referrerReward) || 0;
    const refereeReward = Number(cfg.refereeReward) || 0;

    pendingRecord.status = "completed";
    pendingRecord.referrerReward = referrerReward;
    pendingRecord.refereeReward = refereeReward;
    pendingRecord.completedAt = new Date();
    await pendingRecord.save();

    const updatedReferrer: any = await Customer.findByIdAndUpdate(
      pendingRecord.referrerId,
      {
        $inc: {
          referralCount: 1,
          referralEarnings: referrerReward,
          walletBalance: referrerReward,
        },
      },
      { new: true }
    ).lean();
    if (referrerReward > 0 && updatedReferrer) {
      const after = updatedReferrer.walletBalance || referrerReward;
      await UserWalletTransaction.create({
        userId: pendingRecord.referrerId,
        entryType: "credit",
        transactionType: "referral_reward",
        amount: referrerReward,
        balanceBefore: after - referrerReward,
        balanceAfter: after,
        description: `Referral reward for ${pendingRecord.referralCode}`,
        referenceId: String(pendingRecord._id),
      });
    }
    if (refereeReward > 0) {
      const updatedReferee: any = await Customer.findByIdAndUpdate(
        refObjId,
        { $inc: { walletBalance: refereeReward } },
        { new: true }
      ).lean();
      if (updatedReferee) {
        const after = updatedReferee.walletBalance || refereeReward;
        await UserWalletTransaction.create({
          userId: refObjId,
          entryType: "credit",
          transactionType: "referral_reward",
          amount: refereeReward,
          balanceBefore: after - refereeReward,
          balanceAfter: after,
          description: `Welcome referral bonus (${pendingRecord.referralCode})`,
          referenceId: String(pendingRecord._id),
        });
      }
    }
  } else {
    const cfg = chargesLimits?.driverReferConfig || {
      referrerReward: 500,
      refereeReward: 250,
      requiredTrips: 10,
    };
    const completedCount = await DriverBooking.countDocuments({
      driverId: refObjId,
      bookingStatus: "trip_completed",
    });
    if (completedCount < (Number(cfg.requiredTrips) || 10)) return;

    const referrerReward = Number(cfg.referrerReward) || 0;
    const refereeReward = Number(cfg.refereeReward) || 0;

    pendingRecord.status = "completed";
    pendingRecord.referrerReward = referrerReward;
    pendingRecord.refereeReward = refereeReward;
    pendingRecord.completedAt = new Date();
    await pendingRecord.save();

    await Driver.findByIdAndUpdate(pendingRecord.referrerId, {
      $inc: {
        referralCount: 1,
        referralEarnings: referrerReward,
        walletBalance: referrerReward,
      },
    });
    if (refereeReward > 0) {
      await Driver.findByIdAndUpdate(refObjId, {
        $inc: { walletBalance: refereeReward },
      });
    }
  }
}

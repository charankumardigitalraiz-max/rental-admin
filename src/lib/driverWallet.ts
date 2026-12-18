import mongoose from "mongoose";
import Driver from "@/models/driver";
import DriverWalletTransaction, {
  WalletEntryType,
  WalletTransactionType,
} from "@/models/driverWalletTransaction";

export interface RecordDriverWalletEntryParams {
  driverId: mongoose.Types.ObjectId | string;
  entryType: WalletEntryType;
  transactionType: WalletTransactionType;
  amount: number;
  bookingId?: mongoose.Types.ObjectId | string | null;
  bookingCode?: string;
  withdrawalId?: mongoose.Types.ObjectId | string | null;
  paymentMethod?: string;
  referenceId?: string;
  description: string;
  createdBy?: string;
  allowNegative?: boolean;
  metadata?: Record<string, any>;
}

/**
 * Atomically updates Driver.walletBalance and appends an immutable ledger entry
 * in DriverWalletTransaction.
 */
export async function recordDriverWalletEntry(params: RecordDriverWalletEntryParams) {
  const numericAmount = Math.round(Number(params.amount) * 100) / 100;
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    throw new Error("Wallet transaction amount must be greater than 0");
  }

  const driverObjectId = new mongoose.Types.ObjectId(String(params.driverId));
  const signedDelta = params.entryType === "credit" ? numericAmount : -numericAmount;

  const filter: Record<string, any> = { _id: driverObjectId };
  if (params.entryType === "debit" && params.allowNegative === false) {
    filter.walletBalance = { $gte: numericAmount };
  }

  const updatedDriver = await Driver.findOneAndUpdate(
    filter,
    { $inc: { walletBalance: signedDelta } },
    { new: true }
  );

  if (!updatedDriver) {
    const exists = await Driver.exists({ _id: driverObjectId });
    if (!exists) {
      throw new Error("Driver not found for wallet transaction");
    }
    throw new Error("Insufficient wallet balance");
  }

  const balanceAfter = Math.round((Number(updatedDriver.walletBalance) || 0) * 100) / 100;
  const balanceBefore = Math.round((balanceAfter - signedDelta) * 100) / 100;

  try {
    const transaction = await DriverWalletTransaction.create({
      driverId: driverObjectId,
      entryType: params.entryType,
      transactionType: params.transactionType,
      amount: numericAmount,
      balanceBefore,
      balanceAfter,
      bookingId: params.bookingId ? new mongoose.Types.ObjectId(String(params.bookingId)) : null,
      bookingCode: params.bookingCode || "",
      withdrawalId: params.withdrawalId
        ? new mongoose.Types.ObjectId(String(params.withdrawalId))
        : null,
      paymentMethod: params.paymentMethod || "",
      referenceId: params.referenceId || "",
      description: params.description,
      createdBy: params.createdBy || "system",
      metadata: params.metadata || {},
    });

    return {
      driver: updatedDriver,
      transaction,
      balanceBefore,
      balanceAfter,
    };
  } catch (err) {
    // Roll back balance increment if ledger write failed (e.g. duplicate booking settlement)
    await Driver.findByIdAndUpdate(driverObjectId, {
      $inc: { walletBalance: -signedDelta },
    });
    throw err;
  }
}

/**
 * Settles a completed booking into the driver's wallet ledger:
 * - Scenario A (cash): Customer paid driver directly -> debit platform commission from driver wallet
 * - Scenario B (online): Customer paid via gateway -> credit driver earnings to driver wallet
 *
 * Idempotent: skips if already settled for this booking.
 */
export async function settleCompletedBookingToDriverWallet(booking: any) {
  if (!booking?._id || !booking?.driverId) return null;

  const existing = await DriverWalletTransaction.findOne({
    bookingId: booking._id,
    transactionType: { $in: ["ride_earning", "commission"] },
  }).lean();

  if (existing) {
    return { alreadySettled: true, transaction: existing };
  }

  const totalAmount = Math.round(Number(booking.totalAmount) || 0);
  const rawDriverFee = Math.round(Number(booking.driverFee) || 0);
  const driverEarning =
    rawDriverFee > 0 ? Math.min(totalAmount, rawDriverFee) : Math.round(totalAmount * 0.85);
  const commissionAmount = Math.max(0, totalAmount - driverEarning);

  const method = String(booking.paymentMethod || "cash").toLowerCase().trim();
  const isCash = method === "cash";
  const bookingCode = String(booking.bookingId || booking._id);

  if (isCash) {
    if (commissionAmount <= 0) {
      return { alreadySettled: false, skipped: true, reason: "Zero commission on cash ride" };
    }
    const result = await recordDriverWalletEntry({
      driverId: booking.driverId,
      entryType: "debit",
      transactionType: "commission",
      amount: commissionAmount,
      bookingId: booking._id,
      bookingCode,
      paymentMethod: method,
      description: `Platform commission deducted for cash ride #${bookingCode} (Collected ₹${totalAmount})`,
      createdBy: "booking_settlement",
      allowNegative: true,
      metadata: {
        totalAmount,
        driverEarning,
        commissionAmount,
        collectionMode: "cash",
      },
    });
    return { alreadySettled: false, scenario: "cash_commission_debit", ...result };
  }

  if (driverEarning <= 0) {
    return { alreadySettled: false, skipped: true, reason: "Zero driver earning on online ride" };
  }

  const result = await recordDriverWalletEntry({
    driverId: booking.driverId,
    entryType: "credit",
    transactionType: "ride_earning",
    amount: driverEarning,
    bookingId: booking._id,
    bookingCode,
    paymentMethod: method,
    description: `Ride earning credited for online ride #${bookingCode} (Total ₹${totalAmount} - Commission ₹${commissionAmount})`,
    createdBy: "booking_settlement",
    allowNegative: true,
    metadata: {
      totalAmount,
      driverEarning,
      commissionAmount,
      collectionMode: "online",
    },
  });
  return { alreadySettled: false, scenario: "online_earning_credit", ...result };
}

import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import Driver from "@/models/driver";
import DriverWithdrawal, { WITHDRAWAL_STATUSES } from "@/models/driverWithdrawal";
import { verifyDriver } from "@/lib/auth";
import { recordDriverWalletEntry } from "@/lib/driverWallet";
import { dispatchNotification } from "@/lib/notifications";

export const dynamic = "force-dynamic";

/**
 * GET /api/driver/wallet/withdraw
 * Lists the authenticated driver's withdrawal requests.
 */
export async function GET(request: Request) {
  try {
    const driverPayload: any = verifyDriver(request);
    if (!driverPayload?.id) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Invalid or missing driver token" },
        { status: 401 }
      );
    }

    await connectToDatabase();

    const url = new URL(request.url);
    const status = url.searchParams.get("status")?.trim();
    const filter: Record<string, any> = {
      driverId: new mongoose.Types.ObjectId(driverPayload.id),
    };
    if (status && (WITHDRAWAL_STATUSES as readonly string[]).includes(status)) {
      filter.status = status;
    }

    const withdrawals = await DriverWithdrawal.find(filter)
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    return NextResponse.json(
      {
        success: true,
        data: withdrawals,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error in GET /api/driver/wallet/withdraw:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/driver/wallet/withdraw
 *
 * Creates a withdrawal request with status "pending" and atomically debits
 * the driver's walletBalance with a "withdrawal" ledger entry.
 *
 * Body:
 * {
 *   "amount": 500 (required, > 0),
 *   "bankDetails": { "bankName", "accountHolderName", "accountNumber", "ifscCode", "upiId" } (optional, falls back to Driver profile)
 * }
 */
export async function POST(request: Request) {
  try {
    const driverPayload: any = verifyDriver(request);
    if (!driverPayload?.id) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Invalid or missing driver token" },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const amount = Math.round(Number(body.amount) * 100) / 100;
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { success: false, message: "Withdrawal amount must be greater than 0" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const driver: any = await Driver.findById(driverPayload.id)
      .select("firstName lastName phone driverId walletBalance bankName accountHolderName accountNumber ifscCode upiId")
      .lean();

    if (!driver) {
      return NextResponse.json(
        { success: false, message: "Driver not found" },
        { status: 404 }
      );
    }

    const bankDetails = {
      bankName: body.bankDetails?.bankName || driver.bankName || "",
      accountHolderName: body.bankDetails?.accountHolderName || driver.accountHolderName || "",
      accountNumber: body.bankDetails?.accountNumber || driver.accountNumber || "",
      ifscCode: body.bankDetails?.ifscCode || driver.ifscCode || "",
      upiId: body.bankDetails?.upiId || driver.upiId || "",
    };

    if (!bankDetails.accountNumber && !bankDetails.upiId) {
      return NextResponse.json(
        {
          success: false,
          message: "Please add bank account details or UPI ID before requesting a withdrawal.",
        },
        { status: 400 }
      );
    }

    const withdrawalCode = `WD-${Math.floor(100000 + Math.random() * 900000)}`;

    // Atomically debit driver wallet (fails with 400 if insufficient balance)
    let walletResult;
    try {
      walletResult = await recordDriverWalletEntry({
        driverId: driver._id,
        entryType: "debit",
        transactionType: "withdrawal",
        amount,
        referenceId: withdrawalCode,
        description: `Withdrawal request #${withdrawalCode} (₹${amount})`,
        createdBy: "driver",
        allowNegative: false,
      });
    } catch (debitErr: any) {
      const status = debitErr?.message === "Insufficient wallet balance" ? 400 : 500;
      return NextResponse.json(
        { success: false, message: debitErr?.message || "Failed to debit wallet" },
        { status }
      );
    }

    const withdrawal = await DriverWithdrawal.create({
      withdrawalId: withdrawalCode,
      driverId: driver._id,
      amount,
      status: "pending",
      bankDetails,
      walletTransactionId: walletResult.transaction._id,
    });

    await walletResult.transaction.updateOne({ withdrawalId: withdrawal._id });

    const driverName =
      [driver.firstName, driver.lastName].filter(Boolean).join(" ").trim() ||
      driver.driverId ||
      "Driver";

    dispatchNotification({
      title: `Withdrawal Request #${withdrawalCode}`,
      message: `${driverName} requested a ₹${amount} wallet withdrawal.`,
      targetAudience: "Admin",
      type: "Payment",
      data: {
        withdrawalId: String(withdrawal._id),
        withdrawalCode,
        driverId: String(driver._id),
        amount: String(amount),
        url: `/admin/wallet`,
      },
      sentBy: "Driver Wallet Engine",
    }).catch((err) => console.warn("[DriverWithdrawal] Admin notification warning:", err?.message));

    return NextResponse.json(
      {
        success: true,
        message: "Withdrawal request submitted successfully",
        data: {
          withdrawal,
          walletBalance: walletResult.balanceAfter,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Error in POST /api/driver/wallet/withdraw:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Failed to submit withdrawal request" },
      { status: 500 }
    );
  }
}

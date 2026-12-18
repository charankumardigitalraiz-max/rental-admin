import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import Driver from "@/models/driver";
import DriverWalletTransaction, {
  WALLET_TRANSACTION_TYPES,
} from "@/models/driverWalletTransaction";
import DriverWithdrawal, {
  WITHDRAWAL_STATUSES,
  WithdrawalStatus,
} from "@/models/driverWithdrawal";
import { verifyAdmin } from "@/lib/auth";
import { recordDriverWalletEntry } from "@/lib/driverWallet";
import { dispatchNotification } from "@/lib/notifications";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/driver-wallet
 *
 * Returns driver wallet balances, recent ledger transactions, and withdrawal requests.
 * Optional query params: driverId, transactionType, withdrawalStatus, page, limit
 */
export async function GET(req: NextRequest) {
  try {
    const admin = verifyAdmin(req);
    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Admin access required" },
        { status: 401 }
      );
    }

    await connectToDatabase();

    const url = new URL(req.url);
    const driverId = url.searchParams.get("driverId")?.trim();
    const transactionType = url.searchParams.get("transactionType")?.trim();
    const withdrawalStatus = url.searchParams.get("withdrawalStatus")?.trim();
    const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get("limit") || "50", 10) || 50));

    const txFilter: Record<string, any> = {};
    const wdFilter: Record<string, any> = {};

    if (driverId && mongoose.Types.ObjectId.isValid(driverId)) {
      const oid = new mongoose.Types.ObjectId(driverId);
      txFilter.driverId = oid;
      wdFilter.driverId = oid;
    }
    if (transactionType && (WALLET_TRANSACTION_TYPES as readonly string[]).includes(transactionType)) {
      txFilter.transactionType = transactionType;
    }
    if (withdrawalStatus && (WITHDRAWAL_STATUSES as readonly string[]).includes(withdrawalStatus)) {
      wdFilter.status = withdrawalStatus;
    }

    const [drivers, transactions, withdrawals] = await Promise.all([
      Driver.find({ isRegistered: { $ne: false } })
        .select("firstName lastName phone email driverId walletBalance status isOnline")
        .sort({ walletBalance: -1 })
        .limit(100)
        .lean(),
      DriverWalletTransaction.find(txFilter)
        .populate("driverId", "firstName lastName phone driverId")
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean(),
      DriverWithdrawal.find(wdFilter)
        .populate("driverId", "firstName lastName phone driverId")
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean(),
    ]);

    return NextResponse.json(
      {
        success: true,
        data: {
          drivers,
          transactions,
          withdrawals,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error in GET /api/admin/driver-wallet:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/driver-wallet
 *
 * Supports two admin actions:
 * 1) action: "adjust"
 *    { driverId, entryType: "credit"|"debit", transactionType, amount, description, referenceId }
 * 2) action: "withdrawal_status"
 *    { withdrawalId, status: "pending"|"processing"|"completed"|"failed"|"rejected", utrNumber, remarks }
 *    (Automatically refunds the driver's wallet if transitioning to "failed" or "rejected")
 */
export async function POST(req: NextRequest) {
  try {
    const admin: any = verifyAdmin(req);
    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Admin access required" },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const action = String(body.action || "adjust").trim();

    await connectToDatabase();

    if (action === "withdrawal_status") {
      const targetId = String(body.withdrawalId || body.id || "").trim();
      const nextStatus = String(body.status || "").trim() as WithdrawalStatus;

      if (!targetId || !(WITHDRAWAL_STATUSES as readonly string[]).includes(nextStatus)) {
        return NextResponse.json(
          {
            success: false,
            message: `withdrawalId and valid status (${WITHDRAWAL_STATUSES.join(", ")}) are required`,
          },
          { status: 400 }
        );
      }

      const withdrawal = await DriverWithdrawal.findOne({
        $or: [
          {
            _id: mongoose.Types.ObjectId.isValid(targetId)
              ? new mongoose.Types.ObjectId(targetId)
              : null,
          },
          { withdrawalId: targetId },
        ],
      });

      if (!withdrawal) {
        return NextResponse.json(
          { success: false, message: "Withdrawal request not found" },
          { status: 404 }
        );
      }

      const prevStatus = withdrawal.status;
      if (["completed", "failed", "rejected"].includes(prevStatus)) {
        return NextResponse.json(
          {
            success: false,
            message: `Withdrawal is already finalized as '${prevStatus}'`,
          },
          { status: 400 }
        );
      }

      withdrawal.status = nextStatus;
      if (body.utrNumber) withdrawal.utrNumber = String(body.utrNumber).trim();
      if (body.remarks) withdrawal.remarks = String(body.remarks).trim();
      withdrawal.processedBy = admin.email || admin.id || "admin";
      if (["completed", "failed", "rejected"].includes(nextStatus)) {
        withdrawal.processedAt = new Date();
      }

      let refundTx = null;
      if ((nextStatus === "failed" || nextStatus === "rejected") && !withdrawal.refundTransactionId) {
        const refundResult = await recordDriverWalletEntry({
          driverId: withdrawal.driverId,
          entryType: "credit",
          transactionType: "refund",
          amount: withdrawal.amount,
          withdrawalId: withdrawal._id,
          referenceId: withdrawal.withdrawalId,
          description: `Refund for ${nextStatus} withdrawal #${withdrawal.withdrawalId}${withdrawal.remarks ? ` (${withdrawal.remarks})` : ""}`,
          createdBy: admin.email || admin.id || "admin",
          allowNegative: true,
        });
        withdrawal.refundTransactionId = refundResult.transaction._id as any;
        refundTx = refundResult.transaction;
      }

      await withdrawal.save();

      // Notify driver of withdrawal status update
      try {
        const driver = await Driver.findById(withdrawal.driverId).select("fcmToken").lean();
        if ((driver as any)?.fcmToken) {
          await dispatchNotification({
            title: `Withdrawal ${nextStatus.toUpperCase()}`,
            message:
              nextStatus === "completed"
                ? `Your withdrawal #${withdrawal.withdrawalId} of ₹${withdrawal.amount} has been completed.`
                : nextStatus === "rejected" || nextStatus === "failed"
                ? `Your withdrawal #${withdrawal.withdrawalId} of ₹${withdrawal.amount} was ${nextStatus} and refunded to your wallet.`
                : `Your withdrawal #${withdrawal.withdrawalId} is now ${nextStatus}.`,
            targetAudience: "Drivers",
            token: (driver as any).fcmToken,
            type: "Payment",
            data: {
              withdrawalId: String(withdrawal._id),
              withdrawalCode: withdrawal.withdrawalId,
              status: nextStatus,
            },
          });
        }
      } catch (notifErr: any) {
        console.warn("[AdminWallet] Driver withdrawal notification warning:", notifErr?.message);
      }

      return NextResponse.json(
        {
          success: true,
          message: `Withdrawal #${withdrawal.withdrawalId} updated to '${nextStatus}'`,
          data: {
            withdrawal,
            refundTransaction: refundTx,
          },
        },
        { status: 200 }
      );
    }

    // Default action: "adjust"
    const { driverId, entryType, transactionType = "adjustment", amount, description, referenceId } = body;
    if (!driverId || !["credit", "debit"].includes(entryType)) {
      return NextResponse.json(
        { success: false, message: "driverId and entryType ('credit' or 'debit') are required" },
        { status: 400 }
      );
    }

    if (!(WALLET_TRANSACTION_TYPES as readonly string[]).includes(transactionType)) {
      return NextResponse.json(
        {
          success: false,
          message: `Invalid transactionType. Allowed: ${WALLET_TRANSACTION_TYPES.join(", ")}`,
        },
        { status: 400 }
      );
    }

    const result = await recordDriverWalletEntry({
      driverId,
      entryType,
      transactionType,
      amount: Number(amount),
      referenceId: referenceId ? String(referenceId).trim() : "",
      description:
        String(description || "").trim() ||
        `Admin ${entryType} (${transactionType}) of ₹${amount}`,
      createdBy: admin.email || admin.id || "admin",
      allowNegative: true,
    });

    return NextResponse.json(
      {
        success: true,
        message: `Wallet ${entryType}ed with ₹${amount}`,
        data: {
          walletBalance: result.balanceAfter,
          transaction: result.transaction,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Error in POST /api/admin/driver-wallet:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Failed to update driver wallet" },
      { status: 500 }
    );
  }
}

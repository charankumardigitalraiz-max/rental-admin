import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import Driver from "@/models/driver";
import DriverWalletTransaction, {
  WALLET_TRANSACTION_TYPES,
} from "@/models/driverWalletTransaction";
import DriverWithdrawal from "@/models/driverWithdrawal";
import { verifyDriver } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * GET /api/driver/wallet
 *
 * Returns the authenticated driver's current walletBalance, aggregated summary
 * by transactionType, paginated wallet ledger, and withdrawal requests.
 *
 * Optional query params:
 * - transactionType: ride_earning | commission | wallet_recharge | withdrawal | refund | penalty | adjustment
 * - entryType: credit | debit
 * - page, limit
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

    const driverObjectId = new mongoose.Types.ObjectId(driverPayload.id);
    const url = new URL(request.url);
    const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(url.searchParams.get("limit") || "20", 10) || 20));
    const skip = (page - 1) * limit;

    const txFilter: Record<string, any> = { driverId: driverObjectId };
    const transactionType = url.searchParams.get("transactionType")?.trim();
    if (transactionType && (WALLET_TRANSACTION_TYPES as readonly string[]).includes(transactionType)) {
      txFilter.transactionType = transactionType;
    }
    const entryType = url.searchParams.get("entryType")?.trim();
    if (entryType === "credit" || entryType === "debit") {
      txFilter.entryType = entryType;
    }

    const [driver, transactions, totalTransactions, summaryAgg, withdrawals] = await Promise.all([
      Driver.findById(driverObjectId)
        .select("firstName lastName phone driverId walletBalance bankName accountHolderName accountNumber ifscCode upiId")
        .lean(),
      DriverWalletTransaction.find(txFilter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      DriverWalletTransaction.countDocuments(txFilter),
      DriverWalletTransaction.aggregate([
        { $match: { driverId: driverObjectId } },
        {
          $group: {
            _id: "$transactionType",
            totalAmount: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
      ]),
      DriverWithdrawal.find({ driverId: driverObjectId })
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
    ]);

    if (!driver) {
      return NextResponse.json(
        { success: false, message: "Driver not found" },
        { status: 404 }
      );
    }

    const breakdown: Record<string, { totalAmount: number; count: number }> = {};
    for (const t of WALLET_TRANSACTION_TYPES) {
      breakdown[t] = { totalAmount: 0, count: 0 };
    }
    for (const row of summaryAgg) {
      if (row?._id) {
        breakdown[row._id] = {
          totalAmount: Math.round((row.totalAmount || 0) * 100) / 100,
          count: row.count || 0,
        };
      }
    }

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const [todayTripsAgg] = await DriverWalletTransaction.aggregate([
      {
        $match: {
          driverId: driverObjectId,
          entryType: "credit",
          createdAt: { $gte: startOfDay, $lte: endOfDay },
        },
      },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);

    const todayTrips = Math.round((todayTripsAgg?.total || 0) * 100) / 100;
    const totalWithdrawn = breakdown.withdrawal?.totalAmount || 0;

    const bank = (driver as any).bankDetails || {};
    const accNum = String(bank.accountNumber || "");
    const payoutAccount = {
      bankName: bank.bankName || "",
      maskedAccountNumber: accNum.length >= 4 ? `••${accNum.slice(-4)}` : accNum,
      isLinked: Boolean(accNum && bank.ifscCode),
    };

    return NextResponse.json(
      {
        success: true,
        data: {
          driverId: (driver as any).driverId || String((driver as any)._id),
          walletBalance: Math.round((Number((driver as any).walletBalance) || 0) * 100) / 100,
          todayTrips,
          totalWithdrawn,
          payoutAccount,
          breakdown,
          transactions,
          withdrawals,
          pagination: {
            total: totalTransactions,
            page,
            limit,
            totalPages: Math.ceil(totalTransactions / limit) || 1,
          },
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error in GET /api/driver/wallet:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}

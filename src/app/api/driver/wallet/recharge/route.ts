import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import { verifyDriver } from "@/lib/auth";
import { recordDriverWalletEntry } from "@/lib/driverWallet";

export const dynamic = "force-dynamic";

/**
 * POST /api/driver/wallet/recharge
 *
 * Credits the authenticated driver's wallet after a recharge payment.
 * Body:
 * {
 *   "amount": 500 (required, > 0),
 *   "paymentMethod": "upi" | "razorpay" | "cashfree" (optional),
 *   "referenceId": "pay_..." (optional)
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
    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { success: false, message: "Recharge amount must be greater than 0" },
        { status: 400 }
      );
    }

    const paymentMethod = String(body.paymentMethod || "online").trim();
    const referenceId = String(body.referenceId || body.paymentId || "").trim();

    await connectToDatabase();

    const result = await recordDriverWalletEntry({
      driverId: driverPayload.id,
      entryType: "credit",
      transactionType: "wallet_recharge",
      amount,
      paymentMethod,
      referenceId,
      description: `Wallet recharge of ₹${amount}${referenceId ? ` (Ref: ${referenceId})` : ""}`,
      createdBy: "driver",
      allowNegative: true,
    });

    return NextResponse.json(
      {
        success: true,
        message: `Wallet recharged with ₹${amount} successfully`,
        data: {
          walletBalance: result.balanceAfter,
          transaction: result.transaction,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Error in POST /api/driver/wallet/recharge:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Failed to recharge wallet" },
      { status: 500 }
    );
  }
}

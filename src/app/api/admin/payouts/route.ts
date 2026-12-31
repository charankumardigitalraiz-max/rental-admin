import { NextRequest, NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import DriverWithdrawal from "@/models/driverWithdrawal";
import Driver from "@/models/driver";
import { verifyAdmin } from "@/lib/auth";
import { dispatchNotification } from "@/lib/notifications";
import { recordDriverWalletEntry } from "@/lib/driverWallet";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const admin = verifyAdmin(request);
    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Admin access required" },
        { status: 401 }
      );
    }

    await connectToDatabase();

    const withdrawals = await DriverWithdrawal.find({})
      .populate("driverId", "firstName lastName phone driverId avatar")
      .sort({ createdAt: -1 })
      .lean();

    const data = withdrawals.map((w: any) => {
      const driver = w.driverId && typeof w.driverId === "object" ? w.driverId : null;
      const driverName = driver
        ? [driver.firstName, driver.lastName].filter(Boolean).join(" ") || driver.phone || "Driver"
        : "Driver";

      const rawStatus = String(w.status || "pending").toLowerCase();
      let status: "Pending" | "Completed" | "Rejected" = "Pending";
      if (rawStatus === "completed" || rawStatus === "approved" || rawStatus === "paid") {
        status = "Completed";
      } else if (rawStatus === "rejected" || rawStatus === "failed") {
        status = "Rejected";
      }

      const code = w.withdrawalId || `PAY-${String(w._id).slice(-6).toUpperCase()}`;
      return {
        id: String(w._id),
        payoutId: code,
        payoutNumber: code,
        driverOrStaffName: driverName,
        driverOrStaffPhone: driver?.phone || "",
        driverPhone: driver?.phone || "",
        driverCustomId: driver?.driverId || "",
        driverOrStaffAvatar: driver?.avatar || "",
        driverAvatar: driver?.avatar || "",
        role: "Driver",
        grossAmount: Number(w.amount) || 0,
        platformCommission: Number(w.fee) || 0,
        taxDeducted: Number(w.tds || w.taxDeducted) || 0,
        netPayout: Number(w.netAmount ?? w.amount) || 0,
        bankAccount: w.bankAccount || w.upiId || "Bank / UPI",
        status,
        createdAt: w.createdAt,
      };
    });

    return NextResponse.json({ success: true, data }, { status: 200 });
  } catch (error: any) {
    console.error("GET /api/admin/payouts error:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Failed to fetch payouts" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = verifyAdmin(request);
    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Admin access required" },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { id, status, transactionId, rejectionReason } = body;

    if (!id || !status) {
      return NextResponse.json(
        { success: false, message: "id and status are required" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const normalized = String(status).toLowerCase();
    const dbStatus =
      normalized === "completed" || normalized === "approved"
        ? "completed"
        : normalized === "rejected"
        ? "rejected"
        : "pending";

    const existing: any = await DriverWithdrawal.findById(id).lean();
    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Payout record not found" },
        { status: 404 }
      );
    }

    const updateFields: any = { status: dbStatus, processedAt: new Date() };
    if (transactionId) updateFields.transactionId = String(transactionId).trim();
    if (rejectionReason) updateFields.rejectionReason = String(rejectionReason).trim();

    const updated: any = await DriverWithdrawal.findByIdAndUpdate(
      id,
      { $set: updateFields },
      { new: true }
    );

    // Refund amount back to driver wallet if newly rejected
    if (dbStatus === "rejected" && existing.status !== "rejected" && updated?.driverId) {
      await recordDriverWalletEntry({
        driverId: updated.driverId,
        entryType: "credit",
        transactionType: "withdrawal_refund" as any,
        amount: Number(updated.amount) || 0,
        description: `Withdrawal ${updated.withdrawalId || updated._id} rejected${rejectionReason ? `: ${rejectionReason}` : ""}`,
        withdrawalId: updated._id,
        referenceId: updated.withdrawalId || String(updated._id),
      });
    }

    if (updated.driverId) {
      const driver: any = await Driver.findById(updated.driverId).select("fcmToken").lean();
      if (driver?.fcmToken) {
        dispatchNotification({
          title: `Payout ${dbStatus === "completed" ? "Completed" : dbStatus === "rejected" ? "Rejected" : "Updated"}`,
          message: `Your withdrawal request of ₹${updated.amount} is now ${dbStatus}.`,
          targetAudience: "Drivers",
          targetType: "token",
          tokens: [driver.fcmToken],
          type: "Booking",
          data: { withdrawalId: String(updated._id), status: dbStatus },
          sentBy: "Admin Payouts",
        }).catch(() => {});
      }
    }

    return NextResponse.json({
      success: true,
      message: `Payout marked as ${dbStatus}`,
      data: updated,
    });
  } catch (error: any) {
    console.error("PATCH /api/admin/payouts error:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Failed to update payout" },
      { status: 500 }
    );
  }
}

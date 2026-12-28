import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import DriverBooking from "@/models/driverBooking";
import Customer from "@/models/customer";
import UserWalletTransaction from "@/models/userWalletTransaction";

/**
 * GET /api/cron/auto-cancel-bookings
 * Auto-cancels unaccepted bookings past their cutoff (2h before for local, 24h before for outstation)
 * and refunds paid online bookings to the customer's wallet.
 */
export async function GET() {
  try {
    await connectToDatabase();

    const now = new Date();
    const localCutoff = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    const outstationCutoff = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const expiredBookings = await DriverBooking.find({
      bookingStatus: { $in: ["pending", "confirmed"] },
      $or: [{ driverId: null }, { driverId: { $exists: false } }],
      $and: [
        {
          $or: [
            { serviceType: "local", scheduledStartTime: { $lte: localCutoff } },
            { serviceType: "outstation", scheduledStartTime: { $lte: outstationCutoff } },
          ],
        },
      ],
    });

    let cancelledCount = 0;
    for (const booking of expiredBookings) {
      booking.bookingStatus = "cancelled";
      booking.cancelledBy = "system";
      booking.cancellationReason = "No driver accepted before cutoff time";
      booking.cancelledAt = now;
      await booking.save();
      cancelledCount++;

      if (booking.paymentStatus === "paid" && Number(booking.totalAmount) > 0 && booking.userId) {
        const refundAmt = Math.round(Number(booking.totalAmount));
        const updatedCustomer: any = await Customer.findByIdAndUpdate(
          booking.userId,
          { $inc: { walletBalance: refundAmt } },
          { new: true }
        ).lean();
        if (updatedCustomer) {
          const after = updatedCustomer.walletBalance || refundAmt;
          await UserWalletTransaction.create({
            userId: booking.userId,
            entryType: "credit",
            transactionType: "cancellation_refund",
            amount: refundAmt,
            balanceBefore: after - refundAmt,
            balanceAfter: after,
            description: `Auto-refund for unaccepted booking ${booking.bookingId}`,
            referenceId: String(booking.bookingId),
          });
        }
      }
    }

    return NextResponse.json(
      {
        success: true,
        cancelledCount,
        checkedAt: now.toISOString(),
      },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || "Auto-cancel cron failed" },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import DriverBooking from "@/models/driverBooking";
import CancellationPolicy from "@/models/cancellationPolicy";
import Customer from "@/models/customer";
import UserWalletTransaction from "@/models/userWalletTransaction";
import { verifyUser } from "@/lib/auth";
import mongoose from "mongoose";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userPayload: any = verifyUser(request);

    if (!userPayload) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Invalid or missing token" },
        { status: 401 }
      );
    }

    await connectToDatabase();
    const { id } = await params;

    // Fetch the booking by ID and make sure it belongs to the authenticated user
    const booking = await DriverBooking.findOne({ _id: id, userId: userPayload.id }).lean();

    if (!booking) {
      return NextResponse.json(
        { success: false, message: "Booking not found or unauthorized" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: { booking },
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error fetching driver booking:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/user/driver-booking/[id]
 * Cancel a user booking and calculate cancellation fee from CancellationPolicy
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userPayload: any = verifyUser(request);
    if (!userPayload?.id) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    await connectToDatabase();

    const booking = await DriverBooking.findOne({
      userId: new mongoose.Types.ObjectId(userPayload.id),
      $or: [
        ...(mongoose.Types.ObjectId.isValid(id) ? [{ _id: new mongoose.Types.ObjectId(id) }] : []),
        { bookingId: id },
      ],
    });

    if (!booking) {
      return NextResponse.json({ success: false, message: "Booking not found" }, { status: 404 });
    }

    // Auto-cancel if no driver accepted before cutoff (2h before for local, 24h before for outstation) & refund if paid online
    const now = new Date();
    const cutoffHours = booking.serviceType === "outstation" ? 24 : 2;
    const cutoffTime = booking.scheduledStartTime
      ? new Date(new Date(booking.scheduledStartTime).getTime() - cutoffHours * 60 * 60 * 1000)
      : null;

    if (
      ["pending", "confirmed"].includes(booking.bookingStatus || "") &&
      !booking.driverId &&
      cutoffTime &&
      now >= cutoffTime
    ) {
      booking.bookingStatus = "cancelled";
      booking.cancelledBy = "system";
      booking.cancellationReason = "No driver accepted before cutoff time";
      booking.cancelledAt = now;
      await booking.save();

      if (booking.paymentStatus === "paid" && Number(booking.totalAmount) > 0) {
        const refundAmt = Math.round(Number(booking.totalAmount));
        const updatedCustomer: any = await Customer.findByIdAndUpdate(
          booking.userId,
          { $inc: { walletBalance: refundAmt } },
          { new: true }
        ).lean();
        if (updatedCustomer) {
          const after = updatedCustomer.walletBalance || refundAmt;
          await UserWalletTransaction.create({
            userId: booking.userId!,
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

    if (["trip_completed", "cancelled"].includes(booking.bookingStatus || "")) {
      return NextResponse.json(
        { success: false, message: `Booking is already ${booking.bookingStatus}` },
        { status: 400 }
      );
    }

    const policy: any = await CancellationPolicy.findOne().sort({ updatedAt: -1 }).lean();
    const cfg = policy?.customerConfig || {
      freeCancelWindowMinutes: 5,
      feeAfterAssigned: 50,
      feeAfterArrived: 100,
      outstationCancelFee: 250,
      driverSharePercent: 75,
      maxCancelFeeCap: 500,
    };

    const cancelTime = new Date();
    const refTime = booking.driverAssignedAt ? new Date(booking.driverAssignedAt) : new Date(booking.createdAt);
    const elapsedMinutes = Math.max(0, (cancelTime.getTime() - refTime.getTime()) / 60000);

    let cancellationFee = 0;
    if (booking.serviceType === "outstation") {
      cancellationFee = cfg.outstationCancelFee || 0;
    } else if (booking.bookingStatus === "driver_arrived") {
      cancellationFee = cfg.feeAfterArrived || 0;
    } else if (elapsedMinutes > (cfg.freeCancelWindowMinutes || 0)) {
      cancellationFee = cfg.feeAfterAssigned || 0;
    }

    if (cfg.maxCancelFeeCap > 0) {
      cancellationFee = Math.min(cancellationFee, cfg.maxCancelFeeCap);
    }

    const driverShare = Math.round((cancellationFee * (cfg.driverSharePercent || 0)) / 100);

    booking.bookingStatus = "cancelled";
    booking.cancelledBy = "user";
    booking.cancellationReason = body.reason || body.cancellationReason || "Cancelled by user";
    booking.cancelledAt = cancelTime;
    await booking.save();

    // Refund remaining amount to user wallet if already paid online
    let refundAmount = 0;
    if (booking.paymentStatus === "paid" && Number(booking.totalAmount) > 0) {
      refundAmount = Math.max(0, Math.round(Number(booking.totalAmount) - cancellationFee));
      if (refundAmount > 0) {
        const updatedCustomer: any = await Customer.findByIdAndUpdate(
          booking.userId,
          { $inc: { walletBalance: refundAmount } },
          { new: true }
        ).lean();
        if (updatedCustomer) {
          const after = updatedCustomer.walletBalance || refundAmount;
          await UserWalletTransaction.create({
            userId: booking.userId!,
            entryType: "credit",
            transactionType: "cancellation_refund",
            amount: refundAmount,
            balanceBefore: after - refundAmount,
            balanceAfter: after,
            description: `Refund for cancelled booking ${booking.bookingId} (Fee: ₹${cancellationFee})`,
            referenceId: String(booking.bookingId),
          });
        }
      }
    }

    return NextResponse.json(
      {
        success: true,
        message: "Booking cancelled successfully",
        data: {
          bookingId: booking.bookingId,
          bookingStatus: booking.bookingStatus,
          cancellationFee,
          driverShare,
          refundAmount,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

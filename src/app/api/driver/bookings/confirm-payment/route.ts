import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import DriverBooking from "@/models/driverBooking";
import PaymentConfig from "@/models/paymentConfig";
import { verifyDriver } from "@/lib/auth";
import { emitTripStatusUpdate } from "@/lib/socket";
import { processReferralReward } from "@/lib/referral";
import mongoose from "mongoose";

/**
 * POST /api/driver/bookings/confirm-payment
 * Confirms Razorpay QR / cash payment and marks the ride as trip_completed.
 */
export async function POST(request: Request) {
  try {
    const driverPayload: any = verifyDriver(request);
    if (!driverPayload?.id) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const { bookingId, id, qrCodeId, paymentId, paymentMethod } = body;
    const targetId = bookingId || id;

    if (!targetId) {
      return NextResponse.json({ success: false, message: "bookingId is required" }, { status: 400 });
    }

    await connectToDatabase();
    const driverObjectId = new mongoose.Types.ObjectId(driverPayload.id);

    const booking = await DriverBooking.findOne({
      driverId: driverObjectId,
      $or: [
        ...(mongoose.Types.ObjectId.isValid(targetId)
          ? [{ _id: new mongoose.Types.ObjectId(targetId) }]
          : []),
        { bookingId: targetId },
      ],
    });

    if (!booking) {
      return NextResponse.json({ success: false, message: "Booking not found" }, { status: 404 });
    }

    // If qrCodeId is provided, verify payment status with Razorpay
    if (qrCodeId) {
      const paymentConfig: any = await PaymentConfig.findOne().sort({ updatedAt: -1 }).lean();
      const keyId = paymentConfig?.keyId || process.env.RAZORPAY_KEY_ID;
      const keySecret = paymentConfig?.keySecret || process.env.RAZORPAY_KEY_SECRET;

      const isTestMode = paymentConfig?.mode === "test" || String(keyId || "").startsWith("rzp_test_");

      if (keyId && keySecret && !isTestMode) {
        const authHeader = "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64");
        const qrRes = await fetch(`https://api.razorpay.com/v1/payments/qr_codes/${qrCodeId}`, {
          headers: { Authorization: authHeader },
        });
        const qrJson = await qrRes.json().catch(() => null);
        if (qrRes.ok && qrJson && qrJson.payments_amount_received <= 0) {
          return NextResponse.json(
            { success: false, message: "QR payment not received yet" },
            { status: 400 }
          );
        }
      }
    }

    booking.paymentStatus = "paid";
    if (paymentId) booking.paymentId = String(paymentId);
    if (paymentMethod) booking.paymentMethod = String(paymentMethod);
    booking.bookingStatus = "trip_completed";
    if (!booking.tripCompletedAt) booking.tripCompletedAt = new Date();
    await booking.save();

    processReferralReward(booking.userId, "user").catch(() => {});
    processReferralReward(booking.driverId, "driver").catch(() => {});

    emitTripStatusUpdate(booking.bookingId || "", String(booking._id), "trip_completed", {
      userId: booking.userId ? String(booking.userId) : null,
      driverId: booking.driverId ? String(booking.driverId) : null,
      bookingStatus: booking.bookingStatus,
      paymentStatus: booking.paymentStatus,
      tripCompletedAt: booking.tripCompletedAt,
      totalAmount: booking.totalAmount,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Payment confirmed and ride completed!",
        data: {
          bookingId: booking.bookingId,
          bookingStatus: booking.bookingStatus,
          paymentStatus: booking.paymentStatus,
          tripCompletedAt: booking.tripCompletedAt,
          totalAmount: booking.totalAmount,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || "Failed to confirm payment" },
      { status: 500 }
    );
  }
}

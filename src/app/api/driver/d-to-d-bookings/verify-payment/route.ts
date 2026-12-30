import { NextResponse } from "next/server";
import crypto from "crypto";
import mongoose from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import DriverBooking from "@/models/driverBooking";
import PaymentConfig from "@/models/paymentConfig";
import DriverSubscription from "@/models/driverSubscription";
import Driver from "@/models/driver";
import { verifyDriver } from "@/lib/auth";
import { emitNewAvailableRide } from "@/lib/socket";
import { dispatchNotification } from "@/lib/notifications";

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
    const { bookingId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = body;

    if (!bookingId || !razorpayPaymentId) {
      return NextResponse.json(
        { success: false, message: "bookingId and razorpayPaymentId are required" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const query: any = { sourceDriverId: driverPayload.id, isDriverToDriver: true };
    if (mongoose.Types.ObjectId.isValid(bookingId)) {
      query._id = bookingId;
    } else {
      query.bookingId = bookingId;
    }

    const booking = await DriverBooking.findOne(query);
    if (!booking) {
      return NextResponse.json(
        { success: false, message: "Booking not found" },
        { status: 404 }
      );
    }

    if (booking.paymentStatus === "paid" || booking.paymentStatus === "completed") {
      return NextResponse.json({
        success: true,
        alreadyPaid: true,
        message: "Payment is already verified",
        data: {
          bookingId: booking.bookingId,
          bookingMongoId: booking._id,
          paymentStatus: booking.paymentStatus,
          paymentId: booking.paymentId,
        },
      });
    }

    const paymentConfig: any = await PaymentConfig.findOne().sort({ updatedAt: -1 }).lean();
    const secret = paymentConfig?.keySecret || process.env.RAZORPAY_KEY_SECRET;

    if (secret && razorpayOrderId && razorpaySignature) {
      const expected = crypto
        .createHmac("sha256", secret)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest("hex");

      if (expected !== razorpaySignature) {
        booking.paymentStatus = "failed";
        await booking.save();
        return NextResponse.json(
          { success: false, message: "Invalid payment signature" },
          { status: 400 }
        );
      }
    }

    booking.paymentStatus = "paid";
    booking.paymentId = razorpayPaymentId;
    await booking.save();

    emitNewAvailableRide({
      _id: booking._id,
      bookingId: booking.bookingId,
      isDriverToDriver: true,
      serviceType: booking.serviceType,
      tripType: booking.tripType,
      scheduledStartTime: booking.scheduledStartTime,
      durationHours: booking.durationHours,
      durationDays: booking.durationDays,
      pickupLocation: booking.pickupLocation,
      dropLocation: booking.dropLocation,
      vehicleType: booking.vehicleType,
      driverReturnOption: booking.driverReturnOption || [],
      baseAmount: booking.baseAmount,
      totalAmount: booking.totalAmount,
      bookingStatus: booking.bookingStatus,
      packageNote: booking.packageNote || "",
      createdAt: booking.createdAt,
    });

    try {
      const subscribedDriverIds = await DriverSubscription.find({
        subscriptionStatus: "Active",
        expiryDate: { $gt: new Date() },
      }).distinct("driverId");

      if (subscribedDriverIds.length > 0) {
        const subscribedDrivers = await Driver.find({
          _id: { $in: subscribedDriverIds, $ne: driverPayload.id },
          fcmToken: { $exists: true, $ne: "" },
        })
          .select("fcmToken")
          .lean();

        const fcmTokens = subscribedDrivers.map((d: any) => d.fcmToken).filter(Boolean);
        if (fcmTokens.length > 0) {
          await dispatchNotification({
            title: `New D-to-D Booking #${booking.bookingId || "New"}`,
            message: `New ${booking.serviceType} booking (${booking.bookingId}) available near ${booking.pickupLocation?.address || "pickup"}`,
            targetAudience: "Drivers",
            targetType: "token",
            tokens: fcmTokens,
            type: "Booking",
            data: {
              type: "NEW_RIDE_REQUEST",
              bookingId: booking.bookingId,
              bookingMongoId: booking._id.toString(),
            },
            sentBy: "System Booking Engine",
          });
        }
      }
    } catch (notifErr) {
      console.error("[d-to-d verify-payment] Driver notification error:", notifErr);
    }

    return NextResponse.json({
      success: true,
      message: "Payment verified successfully.",
      data: {
        bookingId: booking.bookingId,
        bookingMongoId: booking._id,
        paymentStatus: booking.paymentStatus,
        paymentId: booking.paymentId,
      },
    });
  } catch (error: any) {
    console.error("Verify D-to-D payment error:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

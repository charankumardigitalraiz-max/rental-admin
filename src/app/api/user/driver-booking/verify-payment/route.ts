import { NextResponse } from "next/server";
import crypto from "crypto";
import mongoose from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import DriverBooking from "@/models/driverBooking";
import PaymentConfig from "@/models/paymentConfig";
import DriverSubscription from "@/models/driverSubscription";
import Driver from "@/models/driver";
import Customer from "@/models/customer";
import { verifyUser } from "@/lib/auth";
import { emitNewAvailableRide } from "@/lib/socket";
import { dispatchNotification } from "@/lib/notifications";

function calculateDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const EARTH_RADIUS_KM = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 100) / 100;
}

export async function POST(request: Request) {
  try {
    const userPayload: any = verifyUser(request);
    if (!userPayload) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Invalid or missing token" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { bookingId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = body;

    if (!bookingId || !razorpayPaymentId) {
      return NextResponse.json(
        { success: false, message: "bookingId and razorpayPaymentId are required" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const query: any = { userId: userPayload.id };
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

    // Broadcast to subscribed drivers now that online payment is verified
    const customer = await Customer.findById(userPayload.id)
      .select("firstName lastName phone email custId")
      .lean();

    const pCoords: number[] | undefined = booking.pickupLocation?.location?.coordinates;
    const dCoords: number[] | undefined = booking.dropLocation?.location?.coordinates;
    let pickupToDropDistanceKm = 0;
    if (
      Array.isArray(pCoords) &&
      pCoords.length >= 2 &&
      Array.isArray(dCoords) &&
      dCoords.length >= 2
    ) {
      const [pLng, pLat] = pCoords.map(Number);
      const [dLng, dLat] = dCoords.map(Number);
      if (
        Number.isFinite(pLat) &&
        Number.isFinite(pLng) &&
        Number.isFinite(dLat) &&
        Number.isFinite(dLng) &&
        !(pLat === 0 && pLng === 0) &&
        !(dLat === 0 && dLng === 0)
      ) {
        pickupToDropDistanceKm = calculateDistanceKm(pLat, pLng, dLat, dLng);
      }
    }

    emitNewAvailableRide({
      _id: booking._id,
      bookingId: booking.bookingId,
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
      estimatedDistance: booking.estimatedDistance || pickupToDropDistanceKm || 0,
      isKmBased:
        (booking.estimatedDistance && booking.estimatedDistance > 0) ||
        (booking.extraKmAmount && booking.extraKmAmount > 0) ||
        false,
      distanceKm: booking.estimatedDistance || pickupToDropDistanceKm || 0,
      pickupToDropDistanceKm,
      bookingStatus: booking.bookingStatus,
      packageNote: booking.packageNote || "",
      userDetails: customer || null,
      createdAt: booking.createdAt,
    });

    try {
      const subscribedDriverIds = await DriverSubscription.find({
        subscriptionStatus: "Active",
        expiryDate: { $gt: new Date() },
      }).distinct("driverId");

      if (subscribedDriverIds.length > 0) {
        const subscribedDrivers = await Driver.find({
          _id: { $in: subscribedDriverIds },
          fcmToken: { $exists: true, $ne: "" },
        })
          .select("fcmToken")
          .lean();

        const fcmTokens = subscribedDrivers.map((d: any) => d.fcmToken).filter(Boolean);
        if (fcmTokens.length > 0) {
          await dispatchNotification({
            title: `New Booking Request #${booking.bookingId || "New"}`,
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
      console.error("[verify-payment] Driver notification error:", notifErr);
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
    console.error("Verify payment error:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

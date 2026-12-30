import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import mongoose from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import ValetBooking from "@/models/valetBooking";
import PaymentConfig from "@/models/paymentConfig";
import { verifyUser } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const userPayload: any = verifyUser(req);
    if (!userPayload?.id) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Invalid or missing user token" },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => ({}));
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

    const booking = await ValetBooking.findOne(query);
    if (!booking) {
      return NextResponse.json(
        { success: false, message: "Valet booking not found" },
        { status: 404 }
      );
    }

    if (booking.paymentStatus === "paid") {
      return NextResponse.json({
        success: true,
        alreadyPaid: true,
        message: "Payment is already verified",
        data: {
          bookingId: booking.bookingId,
          bookingMongoId: booking._id,
          paymentStatus: booking.paymentStatus,
          razorpayPaymentId: (booking as any).razorpayPaymentId,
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
    (booking as any).razorpayPaymentId = razorpayPaymentId;
    if (razorpayOrderId) (booking as any).razorpayOrderId = razorpayOrderId;
    await booking.save();

    return NextResponse.json({
      success: true,
      message: "Payment verified successfully.",
      data: {
        bookingId: booking.bookingId,
        bookingMongoId: booking._id,
        paymentStatus: booking.paymentStatus,
        razorpayPaymentId: (booking as any).razorpayPaymentId,
      },
    });
  } catch (error: any) {
    console.error("Verify valet payment error:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

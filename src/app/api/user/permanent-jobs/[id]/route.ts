import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import PermanentJobBooking from "@/models/permanentJobBooking";
import { verifyUser } from "@/lib/auth";

/**
 * GET /api/user/permanent-jobs/[id]
 * Fetch single booking details
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userPayload: any = verifyUser(request);
    if (!userPayload?.id) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Invalid or missing token" },
        { status: 401 }
      );
    }

    const { id } = await params;
    await connectToDatabase();

    const userId = new mongoose.Types.ObjectId(userPayload.id);
    const query: any = {
      userId,
      $or: [
        ...(mongoose.Types.ObjectId.isValid(id)
          ? [{ _id: new mongoose.Types.ObjectId(id) }]
          : []),
        { bookingId: id },
      ],
    };

    const booking = await PermanentJobBooking.findOne(query)
      .populate("assignedDriverId", "firstName lastName phone email avatar")
      .lean();

    if (!booking) {
      return NextResponse.json(
        { success: false, message: "Permanent job booking not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: true, data: booking },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error fetching single permanent job booking:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/user/permanent-jobs/[id]
 * Customer updates shift timing, special instructions, or cancels booking
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userPayload: any = verifyUser(request);
    if (!userPayload?.id) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Invalid or missing token" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    await connectToDatabase();

    const userId = new mongoose.Types.ObjectId(userPayload.id);
    const query: any = {
      userId,
      $or: [
        ...(mongoose.Types.ObjectId.isValid(id)
          ? [{ _id: new mongoose.Types.ObjectId(id) }]
          : []),
        { bookingId: id },
      ],
    };

    const booking = await PermanentJobBooking.findOne(query);
    if (!booking) {
      return NextResponse.json(
        { success: false, message: "Permanent job booking not found" },
        { status: 404 }
      );
    }

    // Cancellation workflow
    if (body.action === "cancel" || body.status === "cancelled") {
      if (booking.bookingStatus === "cancelled") {
        return NextResponse.json(
          { success: false, message: "Booking is already cancelled" },
          { status: 400 }
        );
      }
      booking.bookingStatus = "cancelled";
      booking.cancelledBy = "user";
      booking.cancellationReason = body.cancellationReason || "Cancelled by customer";
      booking.cancelledAt = new Date();
      await booking.save();

      return NextResponse.json(
        {
          success: true,
          message: "Permanent job booking cancelled successfully",
          booking,
        },
        { status: 200 }
      );
    }

    // Allowed customer updates before assignment
    if (body.shiftTiming) booking.shiftTiming = body.shiftTiming.trim();
    if (body.contactPerson) booking.contactPerson = body.contactPerson.trim();
    if (body.contactPhone) booking.contactPhone = body.contactPhone.trim();
    if (body.specialInstructions !== undefined)
      booking.specialInstructions = body.specialInstructions.trim();

    // Post-payment verification if razorpay fields passed
    if (body.razorpayPaymentId) {
      booking.razorpayPaymentId = body.razorpayPaymentId;
      booking.paymentStatus = "paid";
      if (body.razorpayOrderId) booking.razorpayOrderId = body.razorpayOrderId;
      if (body.razorpaySignature) booking.razorpaySignature = body.razorpaySignature;
    }

    await booking.save();

    return NextResponse.json(
      {
        success: true,
        message: "Permanent job booking updated successfully",
        booking,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error updating permanent job booking:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}


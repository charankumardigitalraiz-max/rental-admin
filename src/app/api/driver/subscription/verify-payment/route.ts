import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import mongoose from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import Driver from "@/models/driver";
import Subscription from "@/models/subscription";
import DriverSubscription from "@/models/driverSubscription";
import PaymentConfig from "@/models/paymentConfig";
import { verifyDriver } from "@/lib/auth";
import { dispatchNotification } from "@/lib/notifications";

export async function POST(req: NextRequest) {
  try {
    const driverPayload: any = verifyDriver(req);
    if (!driverPayload?.id) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Invalid or missing driver token" },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const {
      subscriptionId,
      planId,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    } = body;

    if (!razorpayPaymentId || (!subscriptionId && !planId)) {
      return NextResponse.json(
        {
          success: false,
          message: "razorpayPaymentId and either subscriptionId or planId are required",
        },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const paymentConfig: any = await PaymentConfig.findOne().sort({ updatedAt: -1 }).lean();
    const secret = paymentConfig?.keySecret || process.env.RAZORPAY_KEY_SECRET;

    if (secret && razorpayOrderId && razorpaySignature) {
      const expected = crypto
        .createHmac("sha256", secret)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest("hex");

      if (expected !== razorpaySignature) {
        return NextResponse.json(
          { success: false, message: "Invalid payment signature" },
          { status: 400 }
        );
      }
    }

    const driverObjectId = new mongoose.Types.ObjectId(driverPayload.id);
    let subDoc: any = null;

    if (subscriptionId && mongoose.Types.ObjectId.isValid(subscriptionId)) {
      subDoc = await DriverSubscription.findOne({
        _id: subscriptionId,
        driverId: driverObjectId,
      });
      if (!subDoc) {
        return NextResponse.json(
          { success: false, message: "Subscription not found" },
          { status: 404 }
        );
      }

      if (subDoc.paymentStatus === "Successful" && subDoc.subscriptionStatus === "Active") {
        return NextResponse.json({
          success: true,
          alreadyPaid: true,
          message: "Subscription payment is already verified",
          data: subDoc,
        });
      }

      subDoc.paymentStatus = "Successful";
      subDoc.subscriptionStatus = "Active";
      subDoc.transactionId = razorpayPaymentId;
      await subDoc.save();
    } else if (planId) {
      const driver = await Driver.findById(driverObjectId);
      if (!driver) {
        return NextResponse.json(
          { success: false, message: "Driver not found" },
          { status: 404 }
        );
      }

      let plan = mongoose.Types.ObjectId.isValid(planId)
        ? await Subscription.findById(planId)
        : null;
      if (!plan) {
        plan = await Subscription.findOne({ planName: planId });
      }
      if (!plan) {
        return NextResponse.json(
          { success: false, message: "Subscription plan not found" },
          { status: 404 }
        );
      }

      const startDate = new Date();
      const durationDays = Number((plan as any).durationDays) || 30;
      const expiryDate = new Date(startDate.getTime() + durationDays * 24 * 60 * 60 * 1000);

      subDoc = await DriverSubscription.create({
        driverId: driver._id,
        driverCustomId: driver.driverId || "",
        driverName: [driver.firstName, driver.lastName].filter(Boolean).join(" ") || "Driver",
        driverPhone: driver.phone || "",
        planId: plan._id,
        planName: (plan as any).planName,
        amount: Number((plan as any).price || (plan as any).amount || 0),
        durationDays,
        billingCycle: (plan as any).billingCycle || "monthly",
        features: (plan as any).features || [],
        localEligible: Boolean((plan as any).localEligible),
        outstationEligible: Boolean((plan as any).outstationEligible),
        maxRequestsPerDay: Number((plan as any).maxRequestsPerDay) || 999,
        startDate,
        expiryDate,
        paymentStatus: "Successful",
        paymentMethod: "Razorpay",
        transactionId: razorpayPaymentId,
        subscriptionStatus: "Active",
      });
    }

    dispatchNotification({
      title: "Subscription Activated",
      message: `Your ${subDoc.planName} subscription is now active.`,
      targetAudience: "Drivers",
      targetType: "token",
      tokens: [],
      type: "Booking",
      data: {
        subscriptionId: String(subDoc._id),
        planName: String(subDoc.planName || ""),
      },
      sentBy: "Subscription Engine",
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      message: "Subscription payment verified successfully.",
      data: {
        subscriptionId: subDoc._id,
        planName: subDoc.planName,
        paymentStatus: subDoc.paymentStatus,
        subscriptionStatus: subDoc.subscriptionStatus,
        transactionId: subDoc.transactionId,
        expiryDate: subDoc.expiryDate,
      },
    });
  } catch (error: any) {
    console.error("Verify subscription payment error:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

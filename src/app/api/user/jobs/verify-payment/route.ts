import { NextResponse } from "next/server";
import crypto from "crypto";
import mongoose from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import UserJob from "@/models/userJob";
import PaymentConfig from "@/models/paymentConfig";
import { verifyUser } from "@/lib/auth";
import { emitNewAvailableJob } from "@/lib/socket";
import { dispatchNotification } from "@/lib/notifications";

export async function POST(request: Request) {
  try {
    const userPayload: any = verifyUser(request);
    if (!userPayload?.id) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Invalid or missing token" },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { jobId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = body;

    if (!jobId || !razorpayPaymentId) {
      return NextResponse.json(
        { success: false, message: "jobId and razorpayPaymentId are required" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const query: any = { userId: userPayload.id };
    if (mongoose.Types.ObjectId.isValid(jobId)) {
      query._id = jobId;
    } else {
      query.jobId = jobId;
    }

    const job = await UserJob.findOne(query);
    if (!job) {
      return NextResponse.json(
        { success: false, message: "Job not found" },
        { status: 404 }
      );
    }

    if (job.paymentStatus === "paid") {
      return NextResponse.json({
        success: true,
        alreadyPaid: true,
        message: "Payment is already verified",
        data: {
          jobId: job.jobId,
          jobMongoId: job._id,
          paymentStatus: job.paymentStatus,
          razorpayPaymentId: job.razorpayPaymentId,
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
        job.paymentStatus = "failed";
        await job.save();
        return NextResponse.json(
          { success: false, message: "Invalid payment signature" },
          { status: 400 }
        );
      }
    }

    job.paymentStatus = "paid";
    job.razorpayPaymentId = razorpayPaymentId;
    if (razorpayOrderId) job.razorpayOrderId = razorpayOrderId;
    await job.save();

    emitNewAvailableJob({
      _id: job._id,
      jobId: job.jobId,
      title: job.title,
      monthlySalary: job.monthlySalary,
      joiningDate: job.joiningDate,
      status: job.status,
      paymentStatus: job.paymentStatus,
      createdAt: job.createdAt,
    });

    dispatchNotification({
      title: `New Driver Job Available: ${job.title}`,
      message: `Monthly Salary: ₹${job.monthlySalary}${job.hours ? ` (${job.hours} hrs/day)` : ""}. Tap to view job details.`,
      targetAudience: "Drivers",
      type: "Booking",
      data: {
        jobId: String(job.jobId),
        jobMongoId: String(job._id),
        title: String(job.title),
        monthlySalary: String(job.monthlySalary),
        hours: String(job.hours || 0),
        location: String(job.location || ""),
      },
      sentBy: "User Job Portal",
    }).catch((pushErr) => console.warn("[VerifyJobPayment] Push notification warning (Drivers):", pushErr?.message));

    dispatchNotification({
      title: `New Job Posting #${job.jobId}`,
      message: `${job.title} (₹${job.monthlySalary}/mo) payment verified.`,
      targetAudience: "Admin",
      type: "Booking",
      data: {
        jobId: String(job.jobId),
        jobMongoId: String(job._id),
      },
      sentBy: "User Job Portal",
    }).catch((pushErr) => console.warn("[VerifyJobPayment] Push notification warning (Admin):", pushErr?.message));

    return NextResponse.json({
      success: true,
      message: "Payment verified successfully.",
      data: {
        jobId: job.jobId,
        jobMongoId: job._id,
        paymentStatus: job.paymentStatus,
        razorpayPaymentId: job.razorpayPaymentId,
      },
    });
  } catch (error: any) {
    console.error("Verify job payment error:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import UserJob from "@/models/userJob";
import { verifyUser } from "@/lib/auth";

/**
 * GET /api/user/jobs/[id]
 * Fetch single job by ID or jobId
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

    const query: any = {
      $or: [
        ...(mongoose.Types.ObjectId.isValid(id) ? [{ _id: new mongoose.Types.ObjectId(id) }] : []),
        { jobId: id },
      ],
    };

    const job = await UserJob.findOne(query).lean();
    if (!job) {
      return NextResponse.json(
        { success: false, message: "Job not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: true, data: job },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error fetching single job:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/user/jobs/[id]
 * Update job details or update payment verification status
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
        ...(mongoose.Types.ObjectId.isValid(id) ? [{ _id: new mongoose.Types.ObjectId(id) }] : []),
        { jobId: id },
      ],
    };

    const existingJob = await UserJob.findOne(query);
    if (!existingJob) {
      return NextResponse.json(
        { success: false, message: "Job not found or not owned by user" },
        { status: 404 }
      );
    }

    // Allowed updates
    if (body.title) existingJob.title = body.title.trim();
    if (body.monthlySalary !== undefined) existingJob.monthlySalary = Number(body.monthlySalary);
    if (body.salary !== undefined) existingJob.monthlySalary = Number(body.salary);
    if (body.hours !== undefined) existingJob.hours = Number(body.hours);
    if (body.totalHours !== undefined) existingJob.hours = Number(body.totalHours);
    if (body.description) existingJob.description = body.description.trim();
    if (body.location !== undefined) existingJob.location = body.location;
    if (body.status && ["active", "expired", "closed"].includes(body.status)) {
      existingJob.status = body.status;
    }

    // Razorpay post-creation payment update
    if (body.razorpayPaymentId) {
      existingJob.razorpayPaymentId = body.razorpayPaymentId;
      existingJob.paymentStatus = "paid";
      if (body.razorpayOrderId) existingJob.razorpayOrderId = body.razorpayOrderId;
      if (body.razorpaySignature) existingJob.razorpaySignature = body.razorpaySignature;

      // Extend validity 1 month from payment date if renewed
      if (body.renewValidity === true) {
        const fromDate = new Date();
        const untilDate = new Date(fromDate);
        untilDate.setMonth(untilDate.getMonth() + 1);
        existingJob.validFrom = fromDate;
        existingJob.validUntil = untilDate;
        existingJob.status = "active";
      }
    }

    await existingJob.save();

    return NextResponse.json(
      {
        success: true,
        message: "Job updated successfully",
        job: existingJob,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error updating user job:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/user/jobs/[id]
 * Deletes or closes a user's job listing
 */
export async function DELETE(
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
        ...(mongoose.Types.ObjectId.isValid(id) ? [{ _id: new mongoose.Types.ObjectId(id) }] : []),
        { jobId: id },
      ],
    };

    const deleted = await UserJob.findOneAndDelete(query);
    if (!deleted) {
      return NextResponse.json(
        { success: false, message: "Job not found or not owned by user" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: true, message: "Job deleted successfully" },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error deleting user job:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}


import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import UserJob from "@/models/userJob";
import Customer from "@/models/customer";
import Driver from "@/models/driver";
import { verifyAdmin } from "@/lib/auth";

/**
 * GET /api/admin/jobs/[id]
 * Fetch single job details for admin with populated customer and driver details
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = verifyAdmin(req);
    if (!admin) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Invalid or missing admin token" },
        { status: 401 }
      );
    }

    await connectToDatabase();
    const { id } = await params;

    const query: any = {
      $or: [
        ...(mongoose.Types.ObjectId.isValid(id) ? [{ _id: new mongoose.Types.ObjectId(id) }] : []),
        { jobId: id },
      ],
    };

    const job = await UserJob.findOne(query)
      .populate("userId", "firstName lastName phone email custId avatar")
      .populate("driverId", "firstName lastName phone email driverId avatar city")
      .populate("rejectedDrivers.driverId", "firstName lastName phone driverId")
      .lean();

    if (!job) {
      return NextResponse.json(
        { success: false, error: "Job posting not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: true, data: job },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Admin job GET single error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/admin/jobs/[id]
 * Admin updates status, assigns driver manually, or extends validity
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = verifyAdmin(req);
    if (!admin) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Invalid or missing admin token" },
        { status: 401 }
      );
    }

    await connectToDatabase();
    const { id } = await params;
    const body = await req.json().catch(() => ({}));

    const query: any = {
      $or: [
        ...(mongoose.Types.ObjectId.isValid(id) ? [{ _id: new mongoose.Types.ObjectId(id) }] : []),
        { jobId: id },
      ],
    };

    const job = await UserJob.findOne(query);
    if (!job) {
      return NextResponse.json(
        { success: false, error: "Job posting not found" },
        { status: 404 }
      );
    }

    // Status update
    if (body.status && ["active", "assigned", "expired", "closed"].includes(body.status)) {
      job.status = body.status;
    }

    // Payment status update
    if (body.paymentStatus && ["pending", "paid", "failed"].includes(body.paymentStatus)) {
      job.paymentStatus = body.paymentStatus;
    }

    // Manual driver assignment / unassignment by admin
    if (body.driverId !== undefined) {
      if (body.driverId === null || body.driverId === "") {
        job.driverId = null;
        job.assignedAt = null;
        if (job.status === "assigned") job.status = "active";
      } else if (mongoose.Types.ObjectId.isValid(body.driverId)) {
        job.driverId = new mongoose.Types.ObjectId(body.driverId);
        job.assignedAt = new Date();
        job.status = "assigned";
      }
    }

    // Extend validity
    if (body.extendDays && Number(body.extendDays) > 0) {
      const currentValid = new Date(job.validUntil || Date.now());
      const baseDate = currentValid > new Date() ? currentValid : new Date();
      baseDate.setDate(baseDate.getDate() + Number(body.extendDays));
      job.validUntil = baseDate;
      if (job.status === "expired") job.status = "active";
    }

    await job.save();

    const populated = await UserJob.findById(job._id)
      .populate("userId", "firstName lastName phone email custId")
      .populate("driverId", "firstName lastName phone email driverId")
      .lean();

    return NextResponse.json(
      {
        success: true,
        message: "Job posting updated successfully",
        data: populated,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Admin job PATCH error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/jobs/[id]
 * Admin deletes a job listing
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = verifyAdmin(req);
    if (!admin) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Invalid or missing admin token" },
        { status: 401 }
      );
    }

    await connectToDatabase();
    const { id } = await params;

    const query: any = {
      $or: [
        ...(mongoose.Types.ObjectId.isValid(id) ? [{ _id: new mongoose.Types.ObjectId(id) }] : []),
        { jobId: id },
      ],
    };

    const deleted = await UserJob.findOneAndDelete(query);
    if (!deleted) {
      return NextResponse.json(
        { success: false, error: "Job posting not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: true, message: "Job posting deleted successfully" },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Admin job DELETE error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}


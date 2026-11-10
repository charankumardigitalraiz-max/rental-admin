import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import UserJob from "@/models/userJob";
import Driver from "@/models/driver";
import { verifyDriver } from "@/lib/auth";
import { emitJobTaken } from "@/lib/socket";
import { dispatchNotification } from "@/lib/notifications";

/**
 * POST /api/driver/jobs/[id]/accept
 * Authenticated driver accepts an available job.
 * Once accepted:
 *  - status becomes 'assigned' and driverId is set to this driver.
 *  - Socket event 'job:taken' is emitted so it immediately disappears for all other drivers.
 *  - Cannot be accepted by any other driver.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const driverPayload: any = verifyDriver(request);
    if (!driverPayload?.id) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Invalid or missing driver token" },
        { status: 401 }
      );
    }

    await connectToDatabase();

    const { id } = await params;
    const driverObjectId = new mongoose.Types.ObjectId(driverPayload.id);

    // Verify driver exists
    const driver = await Driver.findById(driverObjectId).lean();
    if (!driver) {
      return NextResponse.json(
        { success: false, message: "Driver not found" },
        { status: 404 }
      );
    }

    // Find the job
    const query: any = {
      $or: [
        ...(mongoose.Types.ObjectId.isValid(id) ? [{ _id: new mongoose.Types.ObjectId(id) }] : []),
        { jobId: id },
      ],
    };

    const job = await UserJob.findOne(query);
    if (!job) {
      return NextResponse.json(
        { success: false, message: "Job not found" },
        { status: 404 }
      );
    }

    // Check if already assigned to someone
    if (job.driverId) {
      const isSelf = job.driverId.toString() === driverObjectId.toString();
      return NextResponse.json(
        {
          success: false,
          message: isSelf
            ? "You have already accepted this job."
            : "This job has already been accepted by another driver.",
        },
        { status: 409 }
      );
    }

    // Check if expired or closed
    if (job.status !== "active" || (job.validUntil && new Date() > new Date(job.validUntil))) {
      return NextResponse.json(
        { success: false, message: "This job listing is no longer active or has expired." },
        { status: 400 }
      );
    }

    // Atomically assign driver to avoid race conditions
    const updatedJob = await UserJob.findOneAndUpdate(
      {
        _id: job._id,
        $or: [{ driverId: null }, { driverId: { $exists: false } }],
        status: "active",
      },
      {
        $set: {
          driverId: driverObjectId,
          assignedAt: new Date(),
          status: "assigned",
        },
      },
      { new: true }
    );

    if (!updatedJob) {
      return NextResponse.json(
        { success: false, message: "This job was just accepted by another driver." },
        { status: 409 }
      );
    }

    // Broadcast socket event so other drivers remove it from their available list immediately
    emitJobTaken(updatedJob.jobId, String(updatedJob._id), {
      driverId: String(driverObjectId),
      driverName: `${driver.firstName || ""} ${driver.lastName || ""}`.trim() || driver.phone,
    });

    // Notify user who posted the job
    dispatchNotification({
      title: `Driver Accepted Your Job: ${updatedJob.title}`,
      message: `${driver.firstName || "A driver"} has accepted your job posting.`,
      targetAudience: "Customers",
      type: "Assignment",
      data: {
        jobId: String(updatedJob.jobId),
        jobMongoId: String(updatedJob._id),
        driverId: String(driverObjectId),
      },
      sentBy: "Job Dispatch Engine",
    }).catch((err) => console.warn("[JobAcceptNotification] notice:", err?.message));

    return NextResponse.json(
      {
        success: true,
        message: "Job accepted successfully. It is now assigned to you.",
        job: updatedJob,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error accepting job by driver:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

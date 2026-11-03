import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import UserJob from "@/models/userJob";
import Driver from "@/models/driver";
import { verifyDriver } from "@/lib/auth";
import { emitJobRejectedByDriver } from "@/lib/socket";

/**
 * POST /api/driver/jobs/[id]/reject
 * Authenticated driver declines/rejects a job.
 * Effect:
 *  - Appends this driver to rejectedDrivers array.
 *  - The job remains available and visible for ALL other drivers.
 *  - The job is excluded from THIS driver's available jobs list.
 *  - Emits socket event to update this driver's client.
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
    const body = await request.json().catch(() => ({}));
    const { reason = "Driver declined the job" } = body;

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

    // If driver already accepted this job earlier, they cannot simply reject it without cancellation workflow
    if (job.driverId && job.driverId.toString() === driverObjectId.toString()) {
      return NextResponse.json(
        { success: false, message: "You have already accepted this job. Use cancellation workflow if required." },
        { status: 400 }
      );
    }

    // Add this driver to the rejected list if not already present
    const alreadyRejected = job.rejectedDrivers?.some(
      (r: any) => r.driverId?.toString() === driverObjectId.toString()
    );

    if (!alreadyRejected) {
      await UserJob.findByIdAndUpdate(job._id, {
        $push: {
          rejectedDrivers: {
            driverId: driverObjectId,
            reason: String(reason || "Driver declined the job"),
            rejectTime: new Date(),
          },
        },
      });
    }

    // Emit socket notification to this driver's private socket room
    emitJobRejectedByDriver(job.jobId, String(driverObjectId));

    return NextResponse.json(
      {
        success: true,
        message: "Job declined. It will no longer appear in your list, but remains available for other drivers.",
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error declining job by driver:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}


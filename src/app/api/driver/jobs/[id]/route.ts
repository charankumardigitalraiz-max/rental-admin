import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import UserJob from "@/models/userJob";
import { verifyDriver } from "@/lib/auth";

/**
 * GET /api/driver/jobs/[id]
 * View details of a specific job
 */
export async function GET(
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

    const { id } = await params;
    await connectToDatabase();

    const query: any = {
      $or: [
        ...(mongoose.Types.ObjectId.isValid(id) ? [{ _id: new mongoose.Types.ObjectId(id) }] : []),
        { jobId: id },
      ],
    };

    const job = await UserJob.findOne(query)
      .populate("userId", "firstName lastName phone email avatar")
      .lean();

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
    console.error("Error fetching job details for driver:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}


import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import UserJob from "@/models/userJob";
import Driver from "@/models/driver";
import { verifyDriver } from "@/lib/auth";

/**
 * GET /api/driver/jobs
 * Lists available job postings for drivers.
 * Rules:
 *  - Only active, non-expired jobs that have not been accepted/assigned to another driver.
 *  - If rejected by this driver, it is excluded from this driver's list.
 *  - If accepted by another driver, it is not shown to any other drivers.
 *  - Supports query filters: ?status=my_accepted to view accepted jobs by this driver.
 */
export async function GET(request: Request) {
  try {
    const driverPayload: any = verifyDriver(request);
    if (!driverPayload?.id) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Invalid or missing driver token" },
        { status: 401 }
      );
    }

    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.max(1, parseInt(searchParams.get("limit") || "10", 10));
    const skip = (page - 1) * limit;
    const view = searchParams.get("view"); // "my_accepted" or "available" (default)

    const driverObjectId = new mongoose.Types.ObjectId(driverPayload.id);
    const now = new Date();

    // Auto-expire listings that have passed validUntil
    await UserJob.updateMany(
      { validUntil: { $lt: now }, status: "active" },
      { status: "expired" }
    );

    let query: any = {};

    if (view === "my_accepted") {
      // Driver wants to see jobs they have accepted
      query = {
        driverId: driverObjectId,
        status: "assigned",
      };
    } else {
      // Default: Available jobs
      // 1. Must be active status
      // 2. Unassigned (driverId is null or not exists)
      // 3. Not expired (validUntil > now)
      // 4. Exclude if this specific driver previously rejected it
      query = {
        status: "active",
        validUntil: { $gt: now },
        $or: [{ driverId: null }, { driverId: { $exists: false } }],
        "rejectedDrivers.driverId": { $nin: [driverObjectId, driverPayload.id] },
      };
    }

    const search = searchParams.get("search");
    if (search && search.trim()) {
      const searchRegex = { $regex: search.trim(), $options: "i" };
      query.$and = [
        ...(query.$and || []),
        {
          $or: [
            { title: searchRegex },
            { description: searchRegex },
            { location: searchRegex },
            { jobId: searchRegex },
          ],
        },
      ];
    }

    const total = await UserJob.countDocuments(query);
    const jobs = await UserJob.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("userId", "firstName lastName phone email avatar")
      .lean();

    return NextResponse.json(
      {
        success: true,
        data: {
          jobs,
          pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit) || 1,
          },
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error fetching driver jobs:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}


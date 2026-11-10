import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import UserJob from "@/models/userJob";
import Customer from "@/models/customer";
import Driver from "@/models/driver";
import { verifyAdmin } from "@/lib/auth";

/**
 * GET /api/admin/jobs
 * Returns paginated jobs list for the Admin portal with complete lookup details:
 * - Customer / User details (name, phone, email, etc.)
 * - Assigned Driver details (if assigned)
 * - Status counts (active, assigned, expired, closed)
 * - Filtering by status, paymentStatus, date range, and search
 */
export async function GET(req: NextRequest) {
  try {
    const admin = verifyAdmin(req);
    if (!admin) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Invalid or missing admin token" },
        { status: 401 }
      );
    }

    await connectToDatabase();

    const url = new URL(req.url);
    const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10));
    const limit = Math.max(1, parseInt(url.searchParams.get("limit") || "10", 10));
    const skip = (page - 1) * limit;

    const status = url.searchParams.get("status");
    const paymentStatus = url.searchParams.get("paymentStatus");
    const search = url.searchParams.get("search");
    const startDate = url.searchParams.get("startDate");
    const endDate = url.searchParams.get("endDate");

    // Automatically update expired jobs whose validUntil < now
    const now = new Date();
    await UserJob.updateMany(
      { validUntil: { $lt: now }, status: "active" },
      { status: "expired" }
    );

    const matchStage: any = {};

    if (status && status !== "All") {
      matchStage.status = status.toLowerCase();
    }

    if (paymentStatus && paymentStatus !== "All") {
      matchStage.paymentStatus = paymentStatus.toLowerCase();
    }

    if (startDate || endDate) {
      matchStage.createdAt = {};
      if (startDate) matchStage.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        matchStage.createdAt.$lte = end;
      }
    }

    if (search && search.trim() !== "") {
      const cleanSearch = search.trim();
      const escaped = cleanSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const searchRegex = { $regex: escaped, $options: "i" };

      // Also search by customer name / phone or driver name
      const [matchedUsers, matchedDrivers] = await Promise.all([
        Customer.find({
          $or: [
            { firstName: searchRegex },
            { lastName: searchRegex },
            { phone: searchRegex },
            { email: searchRegex },
          ],
        }).select("_id").lean(),
        Driver.find({
          $or: [
            { firstName: searchRegex },
            { lastName: searchRegex },
            { phone: searchRegex },
            { driverId: searchRegex },
          ],
        }).select("_id").lean(),
      ]);

      const userIds = matchedUsers.map((u) => u._id);
      const driverIds = matchedDrivers.map((d) => d._id);

      matchStage.$or = [
        { jobId: searchRegex },
        { title: searchRegex },
        { description: searchRegex },
        { location: searchRegex },
        ...(userIds.length > 0 ? [{ userId: { $in: userIds } }] : []),
        ...(driverIds.length > 0 ? [{ driverId: { $in: driverIds } }] : []),
      ];
    }

    // Aggregation pipeline with facets for summary cards and pagination
    const [result] = await UserJob.aggregate([
      {
        $facet: {
          paginatedResults: [
            { $match: matchStage },
            { $sort: { createdAt: -1 } },
            { $skip: skip },
            { $limit: limit },
            // Lookup user details
            {
              $lookup: {
                from: "customers",
                localField: "userId",
                foreignField: "_id",
                as: "userDetails",
                pipeline: [
                  {
                    $project: {
                      firstName: 1,
                      lastName: 1,
                      phone: 1,
                      email: 1,
                      custId: 1,
                      avatar: 1,
                    },
                  },
                ],
              },
            },
            {
              $unwind: {
                path: "$userDetails",
                preserveNullAndEmptyArrays: true,
              },
            },
            // Lookup driver details (if assigned)
            {
              $lookup: {
                from: "drivers",
                localField: "driverId",
                foreignField: "_id",
                as: "driverDetails",
                pipeline: [
                  {
                    $project: {
                      firstName: 1,
                      lastName: 1,
                      phone: 1,
                      email: 1,
                      driverId: 1,
                      avatar: 1,
                      city: 1,
                    },
                  },
                ],
              },
            },
            {
              $unwind: {
                path: "$driverDetails",
                preserveNullAndEmptyArrays: true,
              },
            },
          ],

          // Filtered count
          filteredCount: [{ $match: matchStage }, { $count: "total" }],

          // Global status counts
          globalCounts: [
            {
              $group: {
                _id: null,
                total: { $sum: 1 },
                active: {
                  $sum: { $cond: [{ $eq: ["$status", "active"] }, 1, 0] },
                },
                assigned: {
                  $sum: { $cond: [{ $eq: ["$status", "assigned"] }, 1, 0] },
                },
                expired: {
                  $sum: { $cond: [{ $eq: ["$status", "expired"] }, 1, 0] },
                },
                closed: {
                  $sum: { $cond: [{ $eq: ["$status", "closed"] }, 1, 0] },
                },
                paidCount: {
                  $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, 1, 0] },
                },
                totalRevenue: {
                  $sum: {
                    $cond: [
                      { $eq: ["$paymentStatus", "paid"] },
                      { $ifNull: ["$paymentAmount", 0] },
                      0,
                    ],
                  },
                },
              },
            },
          ],
        },
      },
    ]);

    const jobs = result?.paginatedResults || [];
    const totalFiltered = result?.filteredCount?.[0]?.total || 0;
    const counts = result?.globalCounts?.[0] || {
      total: 0,
      active: 0,
      assigned: 0,
      expired: 0,
      closed: 0,
      paidCount: 0,
      totalRevenue: 0,
    };
    delete counts._id;

    return NextResponse.json(
      {
        success: true,
        data: jobs,
        counts,
        pagination: {
          page,
          limit,
          total: totalFiltered,
          totalPages: Math.ceil(totalFiltered / limit) || 1,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Admin jobs GET error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}


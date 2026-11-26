import { NextRequest, NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import DriverLoginLog from "@/models/driverLoginLog";
import Driver from "@/models/driver";
import { verifyAdmin } from "@/lib/auth";
import mongoose from "mongoose";

/**
 * GET /api/admin/driver-login-logs
 * Retrieves driver login logs for the admin management console with filtering, search, and pagination.
 */
export async function GET(req: NextRequest) {
    try {
        const admin = verifyAdmin(req);
        if (!admin) {
            return NextResponse.json(
                { success: false, message: "Unauthorized: Admin session required" },
                { status: 401 }
            );
        }

        await connectToDatabase();

        const url = new URL(req.url);
        const page = Math.max(1, parseInt(url.searchParams.get("page") || "1"));
        const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get("limit") || "20")));
        const skip = (page - 1) * limit;

        const driverIdFilter = url.searchParams.get("driverId");
        const dateFilter = url.searchParams.get("date");
        const search = url.searchParams.get("search");
        const statusFilter = url.searchParams.get("status");

        const query: any = {};

        // Filter by date (YYYY-MM-DD)
        if (dateFilter) {
            query.date = dateFilter;
        }

        // Filter by specific driver ID or custom driverId (e.g. DRV-8492)
        if (driverIdFilter) {
            if (mongoose.Types.ObjectId.isValid(driverIdFilter)) {
                query.driverId = driverIdFilter;
            } else {
                const driver = await Driver.findOne({ driverId: driverIdFilter });
                if (driver) {
                    query.driverId = driver._id;
                } else {
                    return NextResponse.json({
                        success: true,
                        pagination: {
                            total: 0,
                            page,
                            limit,
                            totalPages: 0,
                            count: 0,
                        },
                        stats: {
                            total: 0,
                            verified: 0,
                            review: 0,
                            blocked: 0,
                        },
                        logs: [],
                    });
                }
            }
        }

        // Filter by verification / driver status
        if (statusFilter && statusFilter.toLowerCase() !== "all") {
            const s = statusFilter.toLowerCase();
            let driverStatusQuery: any = null;
            if (s === "verified" || s === "approved") {
                driverStatusQuery = { status: { $in: ["verified", "approved"] } };
            } else if (s === "under review" || s === "pending" || s === "review" || s === "mismatch flagged") {
                driverStatusQuery = { status: "pending" };
            } else if (s === "blocked" || s === "duty blocked" || s === "suspended") {
                driverStatusQuery = { status: { $in: ["suspended", "blocked", "rejected"] } };
            }

            if (driverStatusQuery) {
                const statusDrivers = await Driver.find(driverStatusQuery).select("_id");
                const statusDriverIds = statusDrivers.map((d) => d._id);

                if (query.driverId) {
                    if (query.driverId.$in) {
                        const intersected = query.driverId.$in.filter((id: any) =>
                            statusDriverIds.some((sid) => sid.toString() === id.toString())
                        );
                        query.driverId = { $in: intersected };
                    } else if (!statusDriverIds.some((sid) => sid.toString() === query.driverId.toString())) {
                        return NextResponse.json({
                            success: true,
                            pagination: { total: 0, page, limit, totalPages: 0, count: 0 },
                            stats: { total: 0, verified: 0, review: 0, blocked: 0 },
                            logs: [],
                        });
                    }
                } else {
                    query.driverId = { $in: statusDriverIds };
                }
            }
        }

        // Search by driver name, phone, or custom driver ID
        if (search && search.trim()) {
            const cleanSearch = search.trim();
            const escapedSearch = cleanSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

            const matchingDrivers = await Driver.find({
                $or: [
                    { firstName: { $regex: escapedSearch, $options: "i" } },
                    { lastName: { $regex: escapedSearch, $options: "i" } },
                    { phone: { $regex: escapedSearch, $options: "i" } },
                    { driverId: { $regex: escapedSearch, $options: "i" } },
                ],
            }).select("_id");

            const driverIds = matchingDrivers.map((d) => d._id);

            if (query.driverId) {
                // If both driverId filter and search were supplied
                if (query.driverId.$in) {
                    const intersected = query.driverId.$in.filter((id: any) =>
                        driverIds.some((did) => did.toString() === id.toString())
                    );
                    query.driverId = { $in: intersected };
                } else if (!driverIds.some((id) => id.toString() === query.driverId.toString())) {
                    return NextResponse.json({
                        success: true,
                        pagination: { total: 0, page, limit, totalPages: 0, count: 0 },
                        stats: { total: 0, verified: 0, review: 0, blocked: 0 },
                        logs: [],
                    });
                }
            } else {
                query.driverId = { $in: driverIds };
            }
        }

        const [total, logs, statsAgg] = await Promise.all([
            DriverLoginLog.countDocuments(query),
            DriverLoginLog.find(query)
                .sort({ loginTime: -1, createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .populate("driverId", "firstName lastName phone email driverId selfie profileImage status isOnline")
                .lean(),
            DriverLoginLog.aggregate([
                {
                    $lookup: {
                        from: "drivers",
                        localField: "driverId",
                        foreignField: "_id",
                        as: "driver",
                    },
                },
                {
                    $unwind: { path: "$driver", preserveNullAndEmptyArrays: true },
                },
                {
                    $group: {
                        _id: {
                            $cond: [
                                { $in: ["$driver.status", ["suspended", "blocked", "rejected"]] },
                                "Duty Blocked",
                                {
                                    $cond: [
                                        { $eq: ["$driver.status", "pending"] },
                                        "Under Review",
                                        "Verified",
                                    ],
                                },
                            ],
                        },
                        count: { $sum: 1 },
                    },
                },
            ]),
        ]);

        const statsMap = {
            total: 0,
            verified: 0,
            review: 0,
            blocked: 0,
        };
        statsAgg.forEach((s: any) => {
            if (s._id === "Verified") statsMap.verified = s.count;
            else if (s._id === "Under Review") statsMap.review = s.count;
            else if (s._id === "Duty Blocked") statsMap.blocked = s.count;
            statsMap.total += s.count;
        });

        // Attach originalImage (the user's registered onboarding KYC image) to each log response
        const formattedLogs = logs.map((log: any) => {
            const driver = log.driverId;
            const originalImage = (driver && typeof driver === "object" ? (driver.selfie || driver.profileImage) : "") || "";
            return {
                ...log,
                originalImage,
                ...(driver && typeof driver === "object"
                    ? {
                        driverId: {
                            ...driver,
                            originalImage,
                        },
                    }
                    : {}),
            };
        });

        const totalPages = Math.ceil(total / limit) || (total === 0 ? 0 : 1);

        return NextResponse.json({
            success: true,
            pagination: {
                total,
                page,
                limit,
                totalPages,
                count: formattedLogs.length,
            },
            stats: statsMap,
            logs: formattedLogs,
        });
    } catch (error: any) {
        console.error("Admin error fetching driver login logs:", error);
        return NextResponse.json(
            {
                success: false,
                message: "Internal server error fetching driver login logs",
                error: error?.message,
            },
            { status: 500 }
        );
    }
}

/**
 * DELETE /api/admin/driver-login-logs?id=...
 * Admin can delete a specific driver login log record.
 */
export async function DELETE(req: NextRequest) {
    try {
        const admin = verifyAdmin(req);
        if (!admin) {
            return NextResponse.json(
                { success: false, message: "Unauthorized: Admin session required" },
                { status: 401 }
            );
        }

        await connectToDatabase();

        const url = new URL(req.url);
        const logId = url.searchParams.get("id");

        if (!logId || !mongoose.Types.ObjectId.isValid(logId)) {
            return NextResponse.json(
                { success: false, message: "Valid log ID is required" },
                { status: 400 }
            );
        }

        const deleted = await DriverLoginLog.findByIdAndDelete(logId);
        if (!deleted) {
            return NextResponse.json(
                { success: false, message: "Driver login log not found" },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            message: "Driver login log deleted successfully",
            id: logId,
        });
    } catch (error: any) {
        console.error("Admin error deleting driver login log:", error);
        return NextResponse.json(
            {
                success: false,
                message: "Internal server error deleting driver login log",
                error: error?.message,
            },
            { status: 500 }
        );
    }
}

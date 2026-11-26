import { NextRequest, NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import DriverLoginLog from "@/models/driverLoginLog";
import Driver from "@/models/driver";
import { verifyDriver } from "@/lib/auth";
import mongoose from "mongoose";

/**
 * POST /api/driver/login-logs
 * Records a driver's login attempt / duty log with their captured image, date, and time.
 */
export async function POST(req: NextRequest) {
    try {
        await connectToDatabase();

        const body = await req.json().catch(() => ({}));
        const { image, date, time } = body;

        // Try getting driverId from authenticated session or request body
        const authDriver: any = verifyDriver(req);
        let requestedDriverId = authDriver?.id || authDriver?._id || body.driverId;

        if (!requestedDriverId) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Driver ID or authenticated session token is required",
                },
                { status: 400 }
            );
        }

        // Find driver by ObjectId or custom driverId (e.g. "DRV-101")
        let driver = null;
        if (mongoose.Types.ObjectId.isValid(requestedDriverId)) {
            driver = await Driver.findById(requestedDriverId);
        }
        if (!driver) {
            driver = await Driver.findOne({ driverId: requestedDriverId });
        }
        if (!driver) {
            return NextResponse.json(
                { success: false, message: "Driver not found" },
                { status: 404 }
            );
        }

        const now = new Date();
        const logDate =
            date && typeof date === "string" && date.trim()
                ? date.trim()
                : now.toISOString().split("T")[0];

        const logTime =
            time && typeof time === "string" && time.trim()
                ? time.trim()
                : now.toLocaleTimeString("en-US", {
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: true,
                });

        const newLog = await DriverLoginLog.create({
            driverId: driver._id,
            image: typeof image === "string" ? image.trim() : "",
            date: logDate,
            time: logTime,
            loginTime: now,
        });

        return NextResponse.json(
            {
                success: true,
                message: "Driver login log recorded successfully",
                log: {
                    id: newLog._id,
                    driverId: driver._id,
                    driverCustomId: driver.driverId,
                    driverName: `${driver.firstName} ${driver.lastName}`.trim(),
                    image: newLog.image,
                    originalImage: driver.selfie || driver.profileImage || "",
                    date: newLog.date,
                    time: newLog.time,
                    loginTime: newLog.loginTime,
                    createdAt: newLog.createdAt,
                },
            },
            { status: 201 }
        );
    } catch (error: any) {
        console.error("Error creating driver login log:", error);
        return NextResponse.json(
            {
                success: false,
                message: "Internal server error recording login log",
                error: error?.message,
            },
            { status: 500 }
        );
    }
}

/**
 * GET /api/driver/login-logs
 * Retrieves driver login logs for the authenticated driver or specified driverId.
 */
export async function GET(req: NextRequest) {
    try {
        await connectToDatabase();

        const url = new URL(req.url);
        const authDriver: any = verifyDriver(req);
        const queryDriverId = url.searchParams.get("driverId") || authDriver?.id || authDriver?._id;

        const page = Math.max(1, parseInt(url.searchParams.get("page") || "1"));
        const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get("limit") || "20")));
        const skip = (page - 1) * limit;

        const query: any = {};

        if (queryDriverId) {
            if (mongoose.Types.ObjectId.isValid(queryDriverId)) {
                query.driverId = queryDriverId;
            } else {
                // If custom driverId string provided, resolve to Driver _id
                const driver = await Driver.findOne({ driverId: queryDriverId });
                if (driver) {
                    query.driverId = driver._id;
                } else {
                    return NextResponse.json({
                        success: true,
                        count: 0,
                        total: 0,
                        page,
                        limit,
                        logs: [],
                    });
                }
            }
        }

        const dateFilter = url.searchParams.get("date");
        if (dateFilter) {
            query.date = dateFilter;
        }

        const [total, logs] = await Promise.all([
            DriverLoginLog.countDocuments(query),
            DriverLoginLog.find(query)
                .sort({ loginTime: -1, createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .populate("driverId", "firstName lastName phone driverId selfie isOnline status")
                .lean(),
        ]);

        const formattedLogs = logs.map((log: any) => {
            const driver = log.driverId;
            const originalImage = (driver && typeof driver === "object" ? driver.selfie : "") || "";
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
            count: formattedLogs.length,
            total,
            page,
            totalPages,
            limit,
            pagination: {
                total,
                page,
                limit,
                totalPages,
                count: formattedLogs.length,
            },
            logs: formattedLogs,
        });
    } catch (error: any) {
        console.error("Error fetching driver login logs:", error);
        return NextResponse.json(
            {
                success: false,
                message: "Internal server error fetching login logs",
                error: error?.message,
            },
            { status: 500 }
        );
    }
}

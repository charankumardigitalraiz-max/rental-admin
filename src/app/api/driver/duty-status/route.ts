import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import Driver from "@/models/driver";
import { verifyDriver } from "@/lib/auth";
import { dispatchNotification } from "@/lib/notifications";

export const dynamic = "force-dynamic";

function parseBooleanInput(value: unknown): boolean | null {
    if (typeof value === "boolean") return value;
    if (typeof value === "string") {
        const normalized = value.trim().toLowerCase();
        if (normalized === "true" || normalized === "1") return true;
        if (normalized === "false" || normalized === "0") return false;
    }
    if (typeof value === "number") {
        if (value === 1) return true;
        if (value === 0) return false;
    }
    return null;
}

async function findDriverByIdentifier(targetId: string) {
    if (mongoose.Types.ObjectId.isValid(targetId)) {
        const byId = await Driver.findById(targetId);
        if (byId) return byId;
    }
    return Driver.findOne({
        $or: [{ driverId: targetId }, { phone: targetId }, { email: targetId }],
    });
}

/**
 * POST or PATCH /api/driver/duty-status
 *
 * Updates the authenticated driver's `isOnline` duty status in the Driver model.
 * Requires driver JWT token (`Authorization: Bearer <token>`).
 * Body:
 * {
 *   "isOnline": true | false (required)
 * }
 */
async function handleDutyStatusUpdate(req: NextRequest) {
    try {
        const driverPayload: any = verifyDriver(req);
        if (!driverPayload?.id) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Unauthorized: Invalid or missing driver token",
                },
                { status: 401 }
            );
        }

        await connectToDatabase();

        const body = await req.json().catch(() => ({}));
        const targetId = String(driverPayload.id).trim();

        const nextIsOnline = parseBooleanInput(body.isOnline);
        if (nextIsOnline === null) {
            return NextResponse.json(
                {
                    success: false,
                    message: "isOnline must be a boolean (true or false).",
                },
                { status: 400 }
            );
        }

        const driver = await findDriverByIdentifier(targetId);
        if (!driver) {
            return NextResponse.json(
                { success: false, message: "Driver not found" },
                { status: 404 }
            );
        }

        driver.isOnline = nextIsOnline;
        await driver.save();

        if (global.io) {
            const payload = {
                id: String(driver._id),
                driverId: driver.driverId || String(driver._id),
                isOnline: Boolean(driver.isOnline),
            };
            global.io.emit("driver:duty_status", payload);
        }

        if (driver.isOnline) {
            const driverName =
                [driver.firstName, driver.lastName].filter(Boolean).join(" ").trim() ||
                driver.driverId ||
                "A driver";
            dispatchNotification({
                title: `Driver Online: ${driverName}`,
                message: `${driverName}${driver.phone ? ` (${driver.phone})` : ""} is now Online and available for rides.`,
                targetAudience: "Admin",
                type: "General",
                data: {
                    driverId: String(driver._id),
                    driverCode: String(driver.driverId || ""),
                    isOnline: "true",
                    url: `/admin/drivers/${driver._id}`,
                },
                sentBy: "Driver Duty Engine",
            }).catch((err) => console.warn("[DutyStatus] Admin push notification warning:", err?.message));
        }

        return NextResponse.json(
            {
                success: true,
                message: `Driver is now ${driver.isOnline ? "Online" : "Offline"}`,
                data: {
                    id: String(driver._id),
                    driverId: driver.driverId || String(driver._id),
                    isOnline: Boolean(driver.isOnline),
                },
            },
            { status: 200 }
        );
    } catch (error: any) {
        console.error("Error in /api/driver/duty-status:", error);
        return NextResponse.json(
            {
                success: false,
                message: error?.message || "Failed to update driver duty status",
            },
            { status: 500 }
        );
    }
}

export async function POST(req: NextRequest) {
    return handleDutyStatusUpdate(req);
}

export async function PATCH(req: NextRequest) {
    return handleDutyStatusUpdate(req);
}

export async function GET(req: NextRequest) {
    try {
        const driverPayload: any = verifyDriver(req);
        if (!driverPayload?.id) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Unauthorized: Invalid or missing driver token",
                },
                { status: 401 }
            );
        }

        await connectToDatabase();

        const targetId = String(driverPayload.id).trim();

        const driver = await findDriverByIdentifier(targetId);
        if (!driver) {
            return NextResponse.json(
                { success: false, message: "Driver not found" },
                { status: 404 }
            );
        }

        return NextResponse.json(
            {
                success: true,
                data: {
                    id: String(driver._id),
                    driverId: driver.driverId || String(driver._id),
                    isOnline: Boolean(driver.isOnline),
                },
            },
            { status: 200 }
        );
    } catch (error: any) {
        console.error("Error in GET /api/driver/duty-status:", error);
        return NextResponse.json(
            {
                success: false,
                message: error?.message || "Failed to fetch driver duty status",
            },
            { status: 500 }
        );
    }
}

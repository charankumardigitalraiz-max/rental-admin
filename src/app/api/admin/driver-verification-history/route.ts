import { NextRequest, NextResponse } from "next/server";
import { GET as getByIdHandler } from "../driver-login-logs/[id]/route";

/**
 * GET /api/admin/driver-verification-history?driverId=...
 * Fallback route for querying verification history via query parameter instead of route segment.
 */
export async function GET(req: NextRequest) {
    const url = new URL(req.url);
    const driverId = url.searchParams.get("driverId") || url.searchParams.get("id");

    if (!driverId) {
        return NextResponse.json(
            { success: false, message: "driverId query parameter is required" },
            { status: 400 }
        );
    }

    return getByIdHandler(req, {
        params: Promise.resolve({ id: driverId }),
    });
}

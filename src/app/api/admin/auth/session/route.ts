import { NextRequest, NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import Admin from "@/models/admin";
import { verifyAdmin } from "@/lib/auth";

/**
 * GET /api/admin/auth/session
 * Validates that the current admin JWT token AND its deviceId are still active in MongoDB.
 * Returns 401 if the token is expired/invalid or if the device was logged out / kicked out.
 */
export async function GET(req: NextRequest) {
  try {
    const adminPayload: any = verifyAdmin(req);
    if (!adminPayload?.id) {
      return NextResponse.json(
        { success: false, code: "TOKEN_EXPIRED", message: "Session expired or invalid" },
        { status: 401 }
      );
    }

    await connectToDatabase();
    const admin = await Admin.findById(adminPayload.id)
      .select("status loginDevices")
      .lean() as any;

    if (!admin || !admin.status) {
      return NextResponse.json(
        { success: false, code: "ACCOUNT_DISABLED", message: "Admin account is inactive" },
        { status: 401 }
      );
    }

    if (adminPayload.deviceId && Array.isArray(admin.loginDevices)) {
      const device = admin.loginDevices.find(
        (d: any) => d.deviceId === adminPayload.deviceId
      );
      if (!device || !device.isActive) {
        return NextResponse.json(
          {
            success: false,
            code: "SESSION_REVOKED",
            message: "You have been logged out from this device.",
          },
          { status: 401 }
        );
      }
    }

    return NextResponse.json(
      {
        success: true,
        active: true,
        adminId: String(adminPayload.id),
        deviceId: adminPayload.deviceId || null,
      },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || "Session check failed" },
      { status: 500 }
    );
  }
}

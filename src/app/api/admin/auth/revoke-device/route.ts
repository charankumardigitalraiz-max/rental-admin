import { NextRequest, NextResponse } from "next/server";
import Admin from "@/models/admin";
import connectToDatabase from "@/lib/mongodb";
import bcrypt from "bcrypt";
import { emitAdminDeviceRevoked } from "@/lib/socket";

/**
 * POST /api/admin/auth/revoke-device
 * Allows an admin on the login screen (authenticated via email + password)
 * to log out an existing active device before proceeding to the dashboard.
 */
export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();
    const body = await req.json().catch(() => ({}));
    const { email, password, deviceId, revokeAll } = body;

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: "Email and password are required" },
        { status: 400 }
      );
    }

    const admin = await Admin.findOne({ email, status: true });
    if (!admin || !admin.password || !bcrypt.compareSync(password, admin.password)) {
      return NextResponse.json(
        { success: false, error: "Invalid credentials" },
        { status: 401 }
      );
    }

    const devices = Array.isArray(admin.loginDevices) ? admin.loginDevices : [];
    const revokedIds: string[] = [];

    if (revokeAll) {
      for (const d of devices) {
        if (d.isActive) {
          d.isActive = false;
          revokedIds.push(d.deviceId);
        }
      }
    } else if (deviceId) {
      const target = devices.find((d: any) => d.deviceId === deviceId);
      if (target) {
        target.isActive = false;
        revokedIds.push(target.deviceId);
      }
    }

    admin.loginDevices = devices;
    await admin.save();

    if (revokedIds.length > 0) {
      emitAdminDeviceRevoked(String(admin._id), revokedIds);
    }

    const remainingActive = devices.filter((d: any) => d.isActive);

    return NextResponse.json(
      {
        success: true,
        message: revokeAll
          ? "All devices logged out"
          : "Device logged out successfully",
        activeDevices: remainingActive.map((d: any) => ({
          deviceId: d.deviceId,
          deviceName: d.deviceName,
          browser: d.browser,
          os: d.os,
          ipAddress: d.ipAddress,
          loggedInAt: d.loggedInAt,
          lastActiveAt: d.lastActiveAt,
        })),
      },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to revoke device" },
      { status: 500 }
    );
  }
}

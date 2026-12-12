import { NextRequest, NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import Admin from "@/models/admin";
import { verifyAdmin } from "@/lib/auth";

/**
 * GET /api/admin/login-devices
 * Returns all login devices across all admin users for global monitoring & management.
 */
export async function GET(request: NextRequest) {
  try {
    const adminPayload = verifyAdmin(request);
    if (!adminPayload) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    await connectToDatabase();

    const admins = await Admin.find({})
      .select("name email role status loginDeviceLimit deviceLimitMode loginDevices")
      .lean() as any[];

    const allDevices: any[] = [];

    for (const adm of admins) {
      const devices = Array.isArray(adm.loginDevices) ? adm.loginDevices : [];
      for (const dev of devices) {
        allDevices.push({
          adminId: String(adm._id),
          adminName: adm.name,
          adminEmail: adm.email,
          adminRole: adm.role,
          loginDeviceLimit: adm.loginDeviceLimit || 1,
          deviceLimitMode: adm.deviceLimitMode || "kick_oldest",
          deviceId: dev.deviceId,
          deviceName: dev.deviceName || "Unknown Device",
          browser: dev.browser || "",
          os: dev.os || "",
          ipAddress: dev.ipAddress || "Unknown",
          loggedInAt: dev.loggedInAt,
          lastActiveAt: dev.lastActiveAt,
          isActive: Boolean(dev.isActive),
        });
      }
    }

    allDevices.sort(
      (a, b) =>
        new Date(b.lastActiveAt || b.loggedInAt || 0).getTime() -
        new Date(a.lastActiveAt || a.loggedInAt || 0).getTime()
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          devices: allDevices,
          totalDevices: allDevices.length,
          activeDevices: allDevices.filter((d) => d.isActive).length,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || "Failed to fetch global login devices" },
      { status: 500 }
    );
  }
}

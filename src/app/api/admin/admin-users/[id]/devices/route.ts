import { NextRequest, NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import Admin from "@/models/admin";
import { verifyAdmin } from "@/lib/auth";
import { emitAdminDeviceRevoked } from "@/lib/socket";
import mongoose from "mongoose";

/**
 * GET /api/admin/admin-users/[id]/devices
 * Returns all login devices for a specific admin user
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const adminPayload = verifyAdmin(request);
    if (!adminPayload) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid admin user ID" },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const adminUser = await Admin.findById(id).select("name email loginDeviceLimit deviceLimitMode loginDevices").lean() as any;

    if (!adminUser) {
      return NextResponse.json(
        { success: false, message: "Admin user not found" },
        { status: 404 }
      );
    }

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.max(1, parseInt(searchParams.get("limit") || "10", 10));
    const skip = (page - 1) * limit;

    const allDevices = Array.isArray(adminUser.loginDevices)
      ? [...adminUser.loginDevices].sort(
          (a: any, b: any) =>
            new Date(b.lastActiveAt || b.loggedInAt).getTime() -
            new Date(a.lastActiveAt || a.loggedInAt).getTime()
        )
      : [];

    const total = allDevices.length;
    const devices = allDevices.slice(skip, skip + limit);

    return NextResponse.json(
      {
        success: true,
        data: {
          loginDeviceLimit: adminUser.loginDeviceLimit || 1,
          deviceLimitMode: adminUser.deviceLimitMode || "kick_oldest",
          devices,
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
    return NextResponse.json(
      { success: false, message: error.message || "Failed to fetch devices" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/admin/admin-users/[id]/devices
 * Update deviceLimitMode ("kick_oldest" | "block_new") or loginDeviceLimit
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const adminPayload = verifyAdmin(request);
    if (!adminPayload) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, message: "Invalid admin user ID" }, { status: 400 });
    }

    const body = await request.json().catch(() => ({}));
    await connectToDatabase();
    const adminUser = await Admin.findById(id);
    if (!adminUser) {
      return NextResponse.json({ success: false, message: "Admin user not found" }, { status: 404 });
    }

    if (body.deviceLimitMode && ["kick_oldest", "block_new"].includes(body.deviceLimitMode)) {
      adminUser.deviceLimitMode = body.deviceLimitMode;
    }
    if (body.loginDeviceLimit !== undefined) {
      adminUser.loginDeviceLimit = Math.max(1, Number(body.loginDeviceLimit) || 1);
    }

    await adminUser.save();

    return NextResponse.json(
      {
        success: true,
        message: "Device limit settings updated",
        data: {
          loginDeviceLimit: adminUser.loginDeviceLimit,
          deviceLimitMode: adminUser.deviceLimitMode,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || "Failed to update device settings" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/admin-users/[id]/devices
 * Revoke a specific device (?deviceId=xxx) or all devices (?all=true)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const adminPayload = verifyAdmin(request);
    if (!adminPayload) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid admin user ID" },
        { status: 400 }
      );
    }

    const { searchParams } = new URL(request.url);
    const deviceId = searchParams.get("deviceId");
    const revokeAll = searchParams.get("all") === "true";

    if (!deviceId && !revokeAll) {
      return NextResponse.json(
        { success: false, message: "Provide deviceId or all=true" },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const adminUser = await Admin.findById(id);

    if (!adminUser) {
      return NextResponse.json(
        { success: false, message: "Admin user not found" },
        { status: 404 }
      );
    }

    const devices = Array.isArray(adminUser.loginDevices) ? adminUser.loginDevices : [];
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
      if (!target) {
        return NextResponse.json(
          { success: false, message: "Device not found" },
          { status: 404 }
        );
      }
      target.isActive = false;
      revokedIds.push(target.deviceId);
    }

    adminUser.loginDevices = devices;
    await adminUser.save();

    if (revokedIds.length > 0) {
      emitAdminDeviceRevoked(String(adminUser._id), revokedIds);
    }

    return NextResponse.json(
      {
        success: true,
        message: revokeAll
          ? "All devices logged out successfully"
          : "Device logged out successfully",
        data: adminUser.loginDevices,
      },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || "Failed to revoke device" },
      { status: 500 }
    );
  }
}

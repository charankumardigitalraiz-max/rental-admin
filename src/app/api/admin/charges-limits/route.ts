import { NextRequest, NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import ChargesLimits from "@/models/chargesLimits";
import { verifyAdmin } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const admin = verifyAdmin(request);
    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Admin access required" },
        { status: 401 }
      );
    }

    await connectToDatabase();
    let config = await ChargesLimits.findOne().sort({ updatedAt: -1 }).lean();

    if (!config) {
      config = await ChargesLimits.create({});
    }

    return NextResponse.json({ success: true, data: config }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || "Failed to fetch charges & limits" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin: any = verifyAdmin(request);
    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Admin access required" },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    await connectToDatabase();

    const updateData = {
      userReferConfig: body.userReferConfig || {},
      driverReferConfig: body.driverReferConfig || {},
      rejectionConfig: body.rejectionConfig || {},
      taxConfig: body.taxConfig || {},
      ...(body.jobPostingConfig ? { jobPostingConfig: body.jobPostingConfig } : {}),
      ...(body.localStationRadiusKm !== undefined
        ? { localStationRadiusKm: Math.max(1, Number(body.localStationRadiusKm) || 30) }
        : {}),
      updatedBy: admin.id ? String(admin.id) : "",
    };

    const updated = await ChargesLimits.findOneAndUpdate({}, updateData, {
      new: true,
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Charges, limits, and Tax/GST settings saved successfully",
        data: updated,
      },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || "Failed to save charges & limits" },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import CancellationPolicy from "@/models/cancellationPolicy";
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
    let policy = await CancellationPolicy.findOne().sort({ updatedAt: -1 }).lean();

    if (!policy) {
      policy = await CancellationPolicy.create({});
    }

    return NextResponse.json({ success: true, data: policy }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || "Failed to fetch cancellation policy" },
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
      customerConfig: body.customerConfig || {},
      driverConfig: body.driverConfig || {},
      waitingConfig: body.waitingConfig || {},
      updatedBy: admin.id ? String(admin.id) : "",
    };

    const updated = await CancellationPolicy.findOneAndUpdate({}, updateData, {
      new: true,
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Cancellation & waiting policy saved successfully",
        data: updated,
      },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || "Failed to save cancellation policy" },
      { status: 500 }
    );
  }
}

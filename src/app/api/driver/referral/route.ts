import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import Driver from "@/models/driver";
import ReferralHistory from "@/models/referralHistory";
import { verifyDriver } from "@/lib/auth";
import { applyReferralCode, generateReferralCode } from "@/lib/referral";
import mongoose from "mongoose";

export async function GET(request: Request) {
  try {
    const driverPayload: any = verifyDriver(request);
    if (!driverPayload?.id) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const driverId = new mongoose.Types.ObjectId(driverPayload.id);
    let driver: any = await Driver.findById(driverId)
      .select("driverId referralCount referralEarnings referredBy")
      .lean();

    if (!driver) {
      return NextResponse.json({ success: false, message: "Driver not found" }, { status: 404 });
    }

    const history = await ReferralHistory.find({
      referrerId: driverId,
      referrerType: "driver",
    })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json(
      {
        success: true,
        data: {
          referralCode: driver.driverId,
          referralCount: driver.referralCount || 0,
          referralEarnings: driver.referralEarnings || 0,
          history,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || "Failed to fetch referral details" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const driverPayload: any = verifyDriver(request);
    if (!driverPayload?.id) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    if (!body.referralCode) {
      return NextResponse.json(
        { success: false, message: "referralCode is required" },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const record = await applyReferralCode(driverPayload.id, "driver", body.referralCode);
    if (!record) {
      return NextResponse.json(
        { success: false, message: "Invalid or self referral code" },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: true, message: "Referral code applied", data: record },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || "Failed to apply referral code" },
      { status: 500 }
    );
  }
}

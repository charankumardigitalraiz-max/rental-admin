import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import Customer from "@/models/customer";
import ReferralHistory from "@/models/referralHistory";
import { verifyUser } from "@/lib/auth";
import { applyReferralCode, generateReferralCode } from "@/lib/referral";
import mongoose from "mongoose";

export async function GET(request: Request) {
  try {
    const userPayload: any = verifyUser(request);
    if (!userPayload?.id) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const userId = new mongoose.Types.ObjectId(userPayload.id);
    let customer: any = await Customer.findById(userId)
      .select("custId referralCount referralEarnings referredBy")
      .lean();

    if (!customer) {
      return NextResponse.json({ success: false, message: "User not found" }, { status: 404 });
    }

    const history = await ReferralHistory.find({
      referrerId: userId,
      referrerType: "user",
    })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json(
      {
        success: true,
        data: {
          referralCode: customer.custId,
          referralCount: customer.referralCount || 0,
          referralEarnings: customer.referralEarnings || 0,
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
    const userPayload: any = verifyUser(request);
    if (!userPayload?.id) {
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
    const record = await applyReferralCode(userPayload.id, "user", body.referralCode);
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

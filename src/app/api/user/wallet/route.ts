import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import Customer from "@/models/customer";
import UserWalletTransaction from "@/models/userWalletTransaction";
import { verifyUser } from "@/lib/auth";
import mongoose from "mongoose";

export async function GET(request: Request) {
  try {
    const userPayload: any = verifyUser(request);
    if (!userPayload?.id) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const userId = new mongoose.Types.ObjectId(userPayload.id);
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.max(1, parseInt(searchParams.get("limit") || "10", 10));
    const skip = (page - 1) * limit;

    const customer: any = await Customer.findById(userId).select("walletBalance").lean();
    if (!customer) {
      return NextResponse.json({ success: false, message: "User not found" }, { status: 404 });
    }

    const [transactions, total] = await Promise.all([
      UserWalletTransaction.find({ userId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      UserWalletTransaction.countDocuments({ userId }),
    ]);

    return NextResponse.json(
      {
        success: true,
        data: {
          walletBalance: customer.walletBalance || 0,
          transactions,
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
      { success: false, message: error.message || "Failed to fetch user wallet" },
      { status: 500 }
    );
  }
}

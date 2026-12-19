import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import Customer from "@/models/customer";
import Driver from "@/models/driver";

/**
 * POST /api/common/delete-account
 * Public endpoint for Play Store / App Store account deletion requests
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { accountType = "user", phone, email, reason = "" } = body;

    if (!phone && !email) {
      return NextResponse.json(
        { success: false, message: "Please provide your registered phone number or email." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const query: any = {};
    if (phone && email) {
      query.$or = [{ phone: String(phone).trim() }, { email: String(email).trim() }];
    } else if (phone) {
      query.phone = String(phone).trim();
    } else if (email) {
      query.email = String(email).trim();
    }

    if (accountType === "driver") {
      const driver = await Driver.findOneAndDelete(query);
      if (!driver) {
        return NextResponse.json(
          { success: false, message: "No driver account found with the provided details." },
          { status: 404 }
        );
      }
    } else {
      const customer = await Customer.findOneAndDelete(query);
      if (!customer) {
        return NextResponse.json(
          { success: false, message: "No customer account found with the provided details." },
          { status: 404 }
        );
      }
    }

    return NextResponse.json(
      {
        success: true,
        message: "Your account and associated personal data have been permanently deleted.",
        reason: reason || undefined,
      },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || "Failed to process account deletion" },
      { status: 500 }
    );
  }
}

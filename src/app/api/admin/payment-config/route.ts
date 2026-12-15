import { NextRequest, NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import PaymentConfig from "@/models/paymentConfig";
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
    let config = await PaymentConfig.findOne().sort({ updatedAt: -1 }).lean();

    if (!config) {
      config = await PaymentConfig.create({
        provider: "razorpay",
        mode: "test",
        keyId: "",
        keySecret: "",
        webhookSecret: "",
        currency: "INR",
        isEnabled: true,
        cashfreeEnabled: false,
        cashfreeMode: "test",
        cashfreeAppId: "",
        cashfreeSecretKey: "",
      });
    }

    return NextResponse.json({ success: true, data: config }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || "Failed to fetch payment config" },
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
      provider: body.provider || "razorpay",
      mode: body.mode === "live" ? "live" : "test",
      keyId: String(body.keyId ?? "").trim(),
      keySecret: String(body.keySecret ?? "").trim(),
      webhookSecret: String(body.webhookSecret ?? "").trim(),
      currency: String(body.currency || "INR").trim().toUpperCase(),
      isEnabled: body.isEnabled !== undefined ? Boolean(body.isEnabled) : true,
      cashfreeEnabled: body.cashfreeEnabled !== undefined ? Boolean(body.cashfreeEnabled) : false,
      cashfreeMode: body.cashfreeMode === "live" ? "live" : "test",
      cashfreeAppId: String(body.cashfreeAppId ?? "").trim(),
      cashfreeSecretKey: String(body.cashfreeSecretKey ?? "").trim(),
      updatedBy: admin.id ? String(admin.id) : "",
    };

    const updated = await PaymentConfig.findOneAndUpdate({}, updateData, {
      new: true,
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Payment configuration saved successfully",
        data: updated,
      },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || "Failed to save payment config" },
      { status: 500 }
    );
  }
}

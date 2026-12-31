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

    const mode = body.mode === "live" ? "live" : "test";
    const testKeyId = String(body.testKeyId ?? (mode === "test" ? body.keyId : "") ?? "").trim();
    const testKeySecret = String(body.testKeySecret ?? (mode === "test" ? body.keySecret : "") ?? "").trim();
    const testWebhookSecret = String(body.testWebhookSecret ?? (mode === "test" ? body.webhookSecret : "") ?? "").trim();
    const liveKeyId = String(body.liveKeyId ?? (mode === "live" ? body.keyId : "") ?? "").trim();
    const liveKeySecret = String(body.liveKeySecret ?? (mode === "live" ? body.keySecret : "") ?? "").trim();
    const liveWebhookSecret = String(body.liveWebhookSecret ?? (mode === "live" ? body.webhookSecret : "") ?? "").trim();

    const cashfreeMode = body.cashfreeMode === "live" ? "live" : "test";
    const cashfreeTestAppId = String(body.cashfreeTestAppId ?? (cashfreeMode === "test" ? body.cashfreeAppId : "") ?? "").trim();
    const cashfreeTestSecretKey = String(body.cashfreeTestSecretKey ?? (cashfreeMode === "test" ? body.cashfreeSecretKey : "") ?? "").trim();
    const cashfreeLiveAppId = String(body.cashfreeLiveAppId ?? (cashfreeMode === "live" ? body.cashfreeAppId : "") ?? "").trim();
    const cashfreeLiveSecretKey = String(body.cashfreeLiveSecretKey ?? (cashfreeMode === "live" ? body.cashfreeSecretKey : "") ?? "").trim();

    const updateData = {
      provider: body.provider || "razorpay",
      mode,
      testKeyId,
      testKeySecret,
      testWebhookSecret,
      liveKeyId,
      liveKeySecret,
      liveWebhookSecret,
      keyId: mode === "live" ? liveKeyId : testKeyId,
      keySecret: mode === "live" ? liveKeySecret : testKeySecret,
      webhookSecret: mode === "live" ? liveWebhookSecret : testWebhookSecret,
      currency: String(body.currency || "INR").trim().toUpperCase(),
      isEnabled: body.isEnabled !== undefined ? Boolean(body.isEnabled) : true,
      cashfreeEnabled: body.cashfreeEnabled !== undefined ? Boolean(body.cashfreeEnabled) : false,
      cashfreeMode,
      cashfreeTestAppId,
      cashfreeTestSecretKey,
      cashfreeLiveAppId,
      cashfreeLiveSecretKey,
      cashfreeAppId: cashfreeMode === "live" ? cashfreeLiveAppId : cashfreeTestAppId,
      cashfreeSecretKey: cashfreeMode === "live" ? cashfreeLiveSecretKey : cashfreeTestSecretKey,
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

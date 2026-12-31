import { NextRequest, NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import EmailSetting from "@/models/emailSetting";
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
    let setting = await EmailSetting.findOne().sort({ updatedAt: -1 }).lean();

    if (!setting) {
      setting = await EmailSetting.create({
        smtpHost: "",
        smtpPort: 587,
        encryption: "tls",
        smtpUser: "",
        smtpPassword: "",
        fromName: "DRIVONIX",
        fromEmail: "",
        googleMapKey: "",
        isEnabled: true,
      });
    }

    return NextResponse.json({ success: true, data: setting }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || "Failed to fetch email settings" },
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
      smtpHost: String(body.smtpHost ?? "").trim(),
      smtpPort: Number(body.smtpPort) || 587,
      encryption: ["tls", "ssl", "none"].includes(body.encryption)
        ? body.encryption
        : "tls",
      smtpUser: String(body.smtpUser ?? "").trim(),
      smtpPassword: String(body.smtpPassword ?? ""),
      fromName: String(body.fromName || "DRIVONIX").trim(),
      fromEmail: String(body.fromEmail ?? "").trim(),
      googleMapKey: String(body.googleMapKey ?? "").trim(),
      isEnabled: body.isEnabled !== undefined ? Boolean(body.isEnabled) : true,
      emailOtpEnabled: body.emailOtpEnabled !== undefined ? Boolean(body.emailOtpEnabled) : false,
      smsEnabled: body.smsEnabled !== undefined ? Boolean(body.smsEnabled) : true,
      otpGenerate: body.otpGenerate !== undefined ? Boolean(body.otpGenerate) : true,
      dummyOtp: String(body.dummyOtp || "1234").trim(),
      smsUsername: String(body.smsUsername ?? "DRIVONIX").trim(),
      smsApiKey: String(body.smsApiKey ?? "a367d2ed8da1cd7b054e").trim(),
      smsSenderId: String(body.smsSenderId ?? "DRIVNX").trim(),
      smsTemplateId: String(body.smsTemplateId ?? "1777179863227996046").trim(),
      updatedBy: admin.id ? String(admin.id) : "",
    };

    const updated = await EmailSetting.findOneAndUpdate({}, updateData, {
      new: true,
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Email settings saved successfully",
        data: updated,
      },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || "Failed to save email settings" },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import Otp from "@/models/otp";
import EmailSetting from "@/models/emailSetting";
import Customer from "@/models/customer";
import { sendOtpSms } from "@/lib/sms";
import { sendEmail } from "@/lib/mailer";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { phone, fcmToken } = body;

    if (!phone) {
      return NextResponse.json(
        { success: false, message: "Phone number is required" },
        { status: 400 }
      );
    }

    // Connect to DB and read Email & SMS/OTP settings
    await connectToDatabase();
    const emailSetting: any = await EmailSetting.findOne().sort({ updatedAt: -1 }).lean();
    const isDynamic = emailSetting ? emailSetting.otpGenerate !== false : process.env.OTP_GENERATE === "true";
    const otp = isDynamic
      ? Math.floor(1000 + Math.random() * 9000).toString()
      : emailSetting?.dummyOtp || process.env.DUMMY_OTP || "1234";

    // Plan B: Send OTP via SMS if enabled
    if (emailSetting ? emailSetting.smsEnabled !== false : true) {
      sendOtpSms(phone, otp, emailSetting || undefined).catch((err) =>
        console.warn("[UserLogin] SMS send warning:", err?.message)
      );
    }

    // Plan A: Send OTP via Email if enabled and customer has email
    if (emailSetting?.emailOtpEnabled) {
      const existingCustomer = await Customer.findOne({ phone }).select("email").lean();
      if (existingCustomer?.email) {
        sendEmail({
          to: existingCustomer.email,
          subject: "Your DRIVONIX Login OTP",
          html: `<p>Your OTP for DRIVONIX app verification is <strong>${otp}</strong>. Please do not share this OTP with anyone.</p>`,
        }).catch((err) => console.warn("[UserLogin] Email OTP warning:", err?.message));
      }
    }

    // Upsert the OTP to ensure only the latest OTP exists per phone number
    await Otp.findOneAndUpdate(
      { phone },
      { phone, otp, createdAt: new Date() },
      { upsert: true, new: true }
    );

    // If fcmToken is provided during login, update the customer record immediately
    if (fcmToken) {
      const Customer = (await import("@/models/customer")).default;
      await Customer.findOneAndUpdate(
        { phone },
        { $set: { fcmToken } }
      );
      try {
        const { subscribeTokensToTopic } = await import("@/lib/firebase-admin");
        await subscribeTokensToTopic([fcmToken], "customers");
        await subscribeTokensToTopic([fcmToken], "all");
      } catch (err: any) {
        console.warn("Could not subscribe customer token on login:", err?.message);
      }
    }

    return NextResponse.json({
      success: true,
      message: "OTP sent successfully to user",
      // otp, // Returning OTP for testing purposes
    });
  } catch (error) {
    console.error("User login error:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import Otp from "@/models/otp";
import Driver from "@/models/driver";
import jwt from "jsonwebtoken";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { phone, otp, fcmToken, firstName, lastName, name } = body;

    if (!phone || !otp) {
      return NextResponse.json(
        { success: false, message: "Phone number and OTP are required" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const otpRecord = await Otp.findOne({ phone });

    if (!otpRecord) {
      return NextResponse.json(
        { success: false, message: "OTP not found or expired" },
        { status: 400 }
      );
    }

    if (otpRecord.otp !== otp) {
      return NextResponse.json(
        { success: false, message: "Invalid OTP" },
        { status: 401 }
      );
    }

    // OTP is valid. Clear it from the database.
    await Otp.deleteOne({ phone });

    // Check if driver exists
    let driver = await Driver.findOne({ phone });

    if (!driver) {
      const nameParts = typeof name === "string" && name.trim() ? name.trim().split(/\s+/) : [];
      const resolvedFirstName =
        (typeof firstName === "string" ? firstName.trim() : "") || nameParts[0] || "";
      const resolvedLastName =
        (typeof lastName === "string" ? lastName.trim() : "") || nameParts.slice(1).join(" ") || "";

      driver = await Driver.create({
        phone,
        firstName: resolvedFirstName || "Driver",
        lastName: resolvedLastName,
        driverId: `DRV-${Date.now()}`,
        status: "pending",
        isVerified: false,
        isOtpVerified: true,
        isRegistered: false,
        ...(fcmToken ? { fcmToken } : {}),
      });

      if (fcmToken) {
        try {
          const { subscribeTokensToTopic } = await import("@/lib/firebase-admin");
          await subscribeTokensToTopic([fcmToken], "drivers");
          await subscribeTokensToTopic([fcmToken], "all");
        } catch (err: any) {
          console.warn("Could not subscribe driver token on verify-otp:", err?.message);
        }
      }

      const token = jwt.sign(
        { id: driver._id, role: "driver" },
        process.env.JWT_SECRET || "fallback",
        { expiresIn: "7d" }
      );

      return NextResponse.json({
        success: true,
        isRegister: false,
        isRegistered: false,
        isOtpVerified: true,
        message: "OTP verified. Driver not registered yet.",
        token,
        driver: {
          id: driver._id,
          firstName: driver.firstName,
          lastName: driver.lastName,
          phone: driver.phone,
          driverId: driver.driverId,
          isOtpVerified: true,
        },
      });
    }

    // Update OTP verification & optional fcmToken for existing driver
    const updateFields: Record<string, any> = { isOtpVerified: true };
    if (fcmToken) {
      updateFields.fcmToken = fcmToken;
    }
    const updated = await Driver.findByIdAndUpdate(
      driver._id,
      { $set: updateFields },
      { new: true }
    );
    if (updated) {
      driver = updated;
    }

    if (fcmToken) {
      try {
        const { subscribeTokensToTopic } = await import("@/lib/firebase-admin");
        await subscribeTokensToTopic([fcmToken], "drivers");
        await subscribeTokensToTopic([fcmToken], "all");
      } catch (err: any) {
        console.warn("Could not subscribe driver token on verify-otp:", err?.message);
      }
    }

    const isReg = driver.isRegistered !== false;

    // Generate token
    const token = jwt.sign(
      { id: driver!._id, role: "driver" },
      process.env.JWT_SECRET || "fallback",
      { expiresIn: "7d" }
    );

    return NextResponse.json({
      success: true,
      isRegister: isReg,
      isRegistered: isReg,
      isOtpVerified: true,
      message: isReg ? "OTP verified and logged in successfully" : "OTP verified. Driver not registered yet.",
      token,
      driver: {
        id: driver._id,
        firstName: driver.firstName,
        lastName: driver.lastName,
        phone: driver.phone,
        email: driver.email,
        driverId: driver.driverId,
        isOtpVerified: true,
      }
    });
  } catch (error) {
    console.error("Driver OTP verification error:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import Driver from "@/models/driver";
import { uploadFile } from "@/lib/uploadFile";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();

    const firstName = formData.get("firstName") as string;
    const lastName = formData.get("lastName") as string;
    const email = formData.get("email") as string;
    const phone = formData.get("phone") as string;
    const address = formData.get("address") as string;
    const licenseNumber = formData.get("licenseNumber") as string;
    const pancardNumber = formData.get("pancardNumber") as string;
    const aadhaarNumber = formData.get("aadhaarNumber") as string;
    const passportId = formData.get("passportId") as string;

    const bankName = (formData.get("bankName") as string) || "";
    const accountHolderName = (formData.get("accountHolderName") as string) || "";
    const accountNumber = (formData.get("accountNumber") as string) || "";
    const ifscCode = (formData.get("ifscCode") as string) || "";
    const upiId = (formData.get("upiId") as string) || "";

    const pancardFile = formData.get("pancard") as File | null;
    const aadhaarCardFrontFile = formData.get("aadhaarCardFront") as File | null;
    const aadhaarCardBackFile = formData.get("aadhaarCardBack") as File | null;
    const drivingLicenseFile = formData.get("drivingLicense") as File | null;
    const selfieFile = formData.get("selfie") as File | null;
    const passportFile = formData.get("passport") as File | null;
    const passbookRaw = formData.get("passbookImage") || formData.get("passbook");
    const passbookFile = passbookRaw instanceof File ? passbookRaw : null;

    if (!firstName || !lastName || !email || !phone || !licenseNumber) {
      return NextResponse.json(
        { success: false, message: "Required fields are missing" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // Check if driver with this email, phone, or license already exists
    const existingByPhone = await Driver.findOne({ phone });
    const conflictDriver = await Driver.findOne({
      ...(existingByPhone ? { _id: { $ne: existingByPhone._id } } : {}),
      $or: [{ email }, { licenseNumber }],
    });

    if (conflictDriver || (existingByPhone && existingByPhone.isRegistered !== false)) {
      return NextResponse.json(
        { success: false, message: "Driver with this email, phone, or license already exists" },
        { status: 409 }
      );
    }

    // Handle file uploads
    const pancard = await uploadFile(pancardFile);
    const aadhaarCardFront = await uploadFile(aadhaarCardFrontFile);
    const aadhaarCardBack = await uploadFile(aadhaarCardBackFile);
    const drivingLicense = await uploadFile(drivingLicenseFile);
    const selfie = await uploadFile(selfieFile);
    const passport = await uploadFile(passportFile);
    const passbookImage =
      (await uploadFile(passbookFile)) ||
      (typeof passbookRaw === "string" && passbookRaw.trim() ? passbookRaw.trim() : undefined);

    let newDriver;
    if (existingByPhone && existingByPhone.isRegistered === false) {
      // Complete registration for OTP-verified partial driver record
      existingByPhone.firstName = firstName;
      existingByPhone.lastName = lastName;
      existingByPhone.email = email;
      existingByPhone.address = address;
      existingByPhone.licenseNumber = licenseNumber;
      existingByPhone.pancardNumber = pancardNumber;
      existingByPhone.aadhaarNumber = aadhaarNumber;
      existingByPhone.passportId = passportId;
      if (bankName) existingByPhone.bankName = bankName;
      if (accountHolderName) existingByPhone.accountHolderName = accountHolderName;
      if (accountNumber) existingByPhone.accountNumber = accountNumber;
      if (ifscCode) existingByPhone.ifscCode = ifscCode;
      if (upiId) existingByPhone.upiId = upiId;
      if (pancard) existingByPhone.pancard = pancard;
      if (aadhaarCardFront) existingByPhone.aadhaarCardFront = aadhaarCardFront;
      if (aadhaarCardBack) existingByPhone.aadhaarCardBack = aadhaarCardBack;
      if (drivingLicense) existingByPhone.drivingLicense = drivingLicense;
      if (selfie) existingByPhone.selfie = selfie;
      if (passport) existingByPhone.passport = passport;
      if (passbookImage) existingByPhone.passbookImage = passbookImage;
      existingByPhone.isOtpVerified = true;
      existingByPhone.isRegistered = true;
      await existingByPhone.save();
      newDriver = existingByPhone;
    } else {
      // Generate unique driver ID
      const driverId = `DRV-${Date.now()}`;

      // Create new driver
      newDriver = await Driver.create({
        firstName,
        lastName,
        email,
        phone,
        address,
        licenseNumber,
        pancardNumber,
        aadhaarNumber,
        passportId,
        bankName,
        accountHolderName,
        accountNumber,
        ifscCode,
        upiId,
        driverId,
        pancard,
        aadhaarCardFront,
        aadhaarCardBack,
        drivingLicense,
        selfie,
        passport,
        passbookImage,
        status: "pending",
        isVerified: true,
        isOtpVerified: true,
        isRegistered: true,
      });
    }

    return NextResponse.json(
      {
        success: true,
        message: "Registration successful. Please wait for admin approval.",
        driver: {
          id: newDriver._id,
          firstName: newDriver.firstName,
          lastName: newDriver.lastName,
          phone: newDriver.phone,
          email: newDriver.email,
          driverId: newDriver.driverId,
          isVerified: newDriver.isVerified ?? false,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Driver registration error:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

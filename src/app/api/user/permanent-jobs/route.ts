import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import PermanentJobBooking from "@/models/permanentJobBooking";
import DriverPricing from "@/models/driverPricing";
import Customer from "@/models/customer";
import Transaction from "@/models/transaction";
import { verifyUser } from "@/lib/auth";
import { dispatchNotification } from "@/lib/notifications";
import crypto from "crypto";

/**
 * GET /api/user/permanent-jobs
 * 1. Returns active permanent job salary packages configured by admin.
 * 2. If ?view=bookings or ?myBookings=true, returns user's permanent job hiring bookings.
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const viewBookings =
      searchParams.get("view") === "bookings" ||
      searchParams.get("myBookings") === "true";

    await connectToDatabase();

    // Case 1: Customer wants to see their permanent job bookings
    if (viewBookings) {
      const userPayload: any = verifyUser(request);
      if (!userPayload?.id) {
        return NextResponse.json(
          { success: false, message: "Unauthorized: Invalid or missing token" },
          { status: 401 }
        );
      }

      const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
      const limit = Math.max(1, parseInt(searchParams.get("limit") || "10", 10));
      const skip = (page - 1) * limit;
      const status = searchParams.get("status");

      const query: any = {
        userId: new mongoose.Types.ObjectId(userPayload.id),
      };
      if (status && status !== "All") {
        query.bookingStatus = status.toLowerCase();
      }

      const total = await PermanentJobBooking.countDocuments(query);
      const bookings = await PermanentJobBooking.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("assignedDriverId", "firstName lastName phone email avatar")
        .lean();

      return NextResponse.json(
        {
          success: true,
          data: {
            bookings,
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
    }

    // Case 2: Return configured permanent job tiers/packages
    const pricing = await DriverPricing.findOne({}).lean();
    let tiers = (pricing as any)?.permanentJobs || [];

    // Filter only active tiers for customer view
    tiers = tiers.filter((t: any) => t.status === "Active" || !t.status);

    return NextResponse.json(
      {
        success: true,
        data: tiers,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error in GET /api/user/permanent-jobs:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/user/permanent-jobs
 * User books/hires a permanent driver based on selected duty hours tier.
 */
export async function POST(request: Request) {
  try {
    const userPayload: any = verifyUser(request);
    if (!userPayload?.id) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Invalid or missing token" },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const {
      tierId,
      totalHours,
      monthlySalary,
      startDate,
      shiftTiming = "09:00 - 18:00",
      vehicleType = "sedan",
      transmission = "manual",
      vehicleNumber = "",
      workLocation,
      contactPerson = "",
      contactPhone = "",
      specialInstructions = "",
      paymentAmount = 0,
      paymentMethod = "razorpay",
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    } = body;

    // Validate required fields
    if (!totalHours || !monthlySalary || !startDate || !workLocation?.address) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Missing required fields: totalHours, monthlySalary, startDate, and workLocation.address are required.",
        },
        { status: 400 }
      );
    }

    const hours = Number(totalHours);
    if (isNaN(hours) || hours <= 0 || hours > 24) {
      return NextResponse.json(
        { success: false, message: "totalHours must be between 1 and 24 hours." },
        { status: 400 }
      );
    }

    const salary = Number(monthlySalary);
    if (isNaN(salary) || salary <= 0) {
      return NextResponse.json(
        { success: false, message: "monthlySalary must be greater than 0." },
        { status: 400 }
      );
    }

    const parsedStartDate = new Date(startDate);
    if (isNaN(parsedStartDate.getTime())) {
      return NextResponse.json(
        { success: false, message: "Invalid startDate format." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const userId = new mongoose.Types.ObjectId(userPayload.id);
    const customer = await Customer.findById(userId).lean();

    // Verify Razorpay payment if credentials and signature provided
    let verifiedPaymentStatus: "pending" | "paid" | "failed" = "pending";
    if (razorpayPaymentId) {
      const razorpaySecret = process.env.RAZORPAY_KEY_SECRET;
      if (razorpaySecret && razorpayOrderId && razorpaySignature) {
        const generatedSignature = crypto
          .createHmac("sha256", razorpaySecret)
          .update(`${razorpayOrderId}|${razorpayPaymentId}`)
          .digest("hex");

        if (generatedSignature === razorpaySignature) {
          verifiedPaymentStatus = "paid";
        } else {
          verifiedPaymentStatus = "failed";
        }
      } else {
        verifiedPaymentStatus = "paid";
      }
    }

    // Format location coordinates
    let coords = [0, 0];
    if (
      Array.isArray(workLocation.location?.coordinates) &&
      workLocation.location.coordinates.length === 2
    ) {
      coords = [
        Number(workLocation.location.coordinates[0]) || 0,
        Number(workLocation.location.coordinates[1]) || 0,
      ];
    } else if (
      Array.isArray(workLocation.coordinates) &&
      workLocation.coordinates.length === 2
    ) {
      coords = [
        Number(workLocation.coordinates[0]) || 0,
        Number(workLocation.coordinates[1]) || 0,
      ];
    }

    // Create the Permanent Job Booking
    const newBooking = await PermanentJobBooking.create({
      userId,
      tierId: tierId || "",
      totalHours: hours,
      monthlySalary: salary,
      startDate: parsedStartDate,
      shiftTiming: shiftTiming.trim(),
      vehicleType,
      transmission,
      vehicleNumber: vehicleNumber.trim(),
      workLocation: {
        address: workLocation.address.trim(),
        city: workLocation.city?.trim() || "",
        location: {
          type: "Point",
          coordinates: coords,
        },
      },
      contactPerson:
        contactPerson.trim() ||
        (customer
          ? `${customer.firstName || ""} ${customer.lastName || ""}`.trim()
          : ""),
      contactPhone: contactPhone.trim() || customer?.phone || "",
      specialInstructions: specialInstructions.trim(),
      paymentAmount: Number(paymentAmount) || 0,
      paymentMethod,
      paymentStatus: verifiedPaymentStatus,
      razorpayOrderId: razorpayOrderId || null,
      razorpayPaymentId: razorpayPaymentId || null,
      razorpaySignature: razorpaySignature || null,
      bookingStatus: "pending",
    });

    // If payment was completed, log transaction
    if (verifiedPaymentStatus === "paid" && Number(paymentAmount) > 0) {
      try {
        await Transaction.create({
          customerId: userId,
          serviceType: "permanent_driver_booking",
          customerOrDriverName: customer
            ? `${customer.firstName || ""} ${customer.lastName || ""}`.trim() ||
              customer.phone
            : "User",
          planName: `Permanent Driver: ${hours} Hours/Day`,
          amount: Number(paymentAmount),
          method: "Razorpay",
          payoutAmount: 0,
          platformCommission: Number(paymentAmount),
          status: "completed",
        });
      } catch (txnErr: any) {
        console.warn("Permanent job transaction log notice:", txnErr?.message);
      }
    }

    // Dispatch notification to admins
    dispatchNotification({
      title: `New Permanent Driver Booking #${newBooking.bookingId}`,
      message: `${hours} Hours duty requested by ${customer?.firstName || "Customer"}. Monthly Salary: ₹${salary.toLocaleString()}.`,
      targetAudience: "Admin",
      type: "Booking",
      data: {
        bookingId: String(newBooking._id),
        referenceNumber: newBooking.bookingId,
        serviceType: "permanent_driver",
      },
      sentBy: "Permanent Booking Engine",
    }).catch((err) =>
      console.warn("[PermanentJobNotification] notice:", err?.message)
    );

    return NextResponse.json(
      {
        success: true,
        message: "Permanent driver booking created successfully.",
        booking: newBooking,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Error creating permanent job booking:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}


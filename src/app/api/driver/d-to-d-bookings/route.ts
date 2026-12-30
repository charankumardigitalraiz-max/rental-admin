import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import DriverBooking from "@/models/driverBooking";
import Driver from "@/models/driver";
import { verifyDriver } from "@/lib/auth";
import { emitNewAvailableRide } from "@/lib/socket";
import { dispatchNotification } from "@/lib/notifications";
import mongoose from "mongoose";

/**
 * POST /api/driver/d-to-d-bookings
 * Driver initiates a Driver-to-Driver booking without backend price recalculation.
 * Saved in the unified DriverBooking model (with isDriverToDriver: true).
 * All pricing, timing, location, vehicle, and driverReturnOption fields come directly from the frontend request body.
 */
export async function POST(request: Request) {
  try {
    const driverPayload: any = verifyDriver(request);

    if (!driverPayload) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Invalid or missing driver token" },
        { status: 401 }
      );
    }

    const body = await request.json();
    await connectToDatabase();

    const sourceDriverId = driverPayload.id;

    // Validate required fields
    const {
      serviceType,
      tripType,
      scheduledStartTime,
    } = body;

    if (!serviceType || !tripType || !scheduledStartTime) {
      return NextResponse.json(
        {
          success: false,
          message: "Missing required fields: serviceType, tripType, and scheduledStartTime are required.",
        },
        { status: 400 }
      );
    }

    // --- OLD CODE (Commented out): ---
    // body.isDriverToDriver = true;
    // body.sourceDriverId = new mongoose.Types.ObjectId(sourceDriverId);

    // --- NEW CODE: ---
    // Explicitly set bookingType to "driver" so Mongoose pre-save hook properly maintains isDriverToDriver: true
    body.bookingType = "driver";
    body.isDriverToDriver = true;

    // Set sourceDriverId from authenticated driver token
    body.sourceDriverId = new mongoose.Types.ObjectId(sourceDriverId);

    // Prevent self-assignment: if driverId was inadvertently sent as the source driver's id, clear it so it stays available
    if (body.driverId && String(body.driverId) === String(sourceDriverId)) {
      body.driverId = null;
    }

    // Optional user/customer if provided
    if (body.userId && mongoose.Types.ObjectId.isValid(body.userId)) {
      body.userId = new mongoose.Types.ObjectId(body.userId);
    } else {
      body.userId = null;
    }

    // Optional linked customer driverBooking if provided
    if (body.driverBookingId && mongoose.Types.ObjectId.isValid(body.driverBookingId)) {
      body.driverBookingId = new mongoose.Types.ObjectId(body.driverBookingId);
      // If packageNote not explicitly supplied, inherit it from the source booking if available
      if (!body.packageNote) {
        try {
          const sourceBooking = await DriverBooking.findById(body.driverBookingId).select("packageNote").lean();
          if (sourceBooking?.packageNote) {
            body.packageNote = sourceBooking.packageNote;
          }
        } catch (e) {
          // Ignore lookup errors, non-blocking
        }
      }
    }

    // Ensure driverReturnOption is array of strings as sent from frontend
    if (body.driverReturnOption && Array.isArray(body.driverReturnOption)) {
      body.driverReturnOption = body.driverReturnOption.map((item: any) => String(item));
    } else {
      body.driverReturnOption = [];
    }

    // Strictly 0 platform fee for Driver-to-Driver bookings
    body.platformFee = 0;

    // --- OLD CODE (Commented out): ---
    // if (!body.bookingStatus) {
    //   body.bookingStatus = body.driverId ? "driver_assigned" : "pending";
    // }

    // --- NEW CODE: ---
    // If no external driver assigned yet, ensure status is "pending" so it appears in available-rides
    if (!body.bookingStatus || !body.driverId) {
      body.bookingStatus = "pending";
      body.driverId = null;
    } else {
      body.bookingStatus = "driver_assigned";
    }

    // Create the booking directly in DriverBooking with frontend values (no backend recalculation)
    const newBooking = await DriverBooking.create(body);

    // Fetch source driver details for notification / socket broadcasting
    const sourceDriver = await Driver.findById(sourceDriverId)
      .select("firstName lastName phone email driverId avatar")
      .lean();

    const isCashOrPaid =
      String(newBooking.paymentMethod || "cash").toLowerCase() === "cash" ||
      newBooking.paymentStatus === "paid" ||
      newBooking.paymentStatus === "completed";

    if (isCashOrPaid) {
      // Broadcast in real-time to all connected drivers
      emitNewAvailableRide({
      _id: newBooking._id,
      bookingId: newBooking.bookingId,
      sourceDriverId: newBooking.sourceDriverId,
      serviceType: newBooking.serviceType,
      tripType: newBooking.tripType,
      driverReturnOption: newBooking.driverReturnOption || [],
      scheduledStartTime: newBooking.scheduledStartTime,
      durationHours: newBooking.durationHours,
      durationDays: newBooking.durationDays,
      returnDate: newBooking.returnDate,
      pickupLocation: newBooking.pickupLocation,
      dropLocation: newBooking.dropLocation,
      vehicleType: newBooking.vehicleType,
      baseAmount: newBooking.baseAmount,
      driverFee: newBooking.driverFee,
      taxAmount: newBooking.taxAmount || 0,
      totalAmount: newBooking.totalAmount,
      estimatedDistance: newBooking.estimatedDistance || 0,
      isKmBased: (newBooking.estimatedDistance && newBooking.estimatedDistance > 0) || (newBooking.extraKmAmount && newBooking.extraKmAmount > 0) || false,
      distanceKm: newBooking.estimatedDistance || 0,
      bookingStatus: newBooking.bookingStatus,
      packageNote: newBooking.packageNote || "",
      isDriverToDriver: true,
      sourceDriverDetails: sourceDriver || null,
      userDetails: sourceDriver ? {
        firstName: sourceDriver.firstName,
        lastName: sourceDriver.lastName,
        phone: sourceDriver.phone,
        email: sourceDriver.email,
        custId: sourceDriver.driverId,
      } : null,
      createdAt: newBooking.createdAt,
    });

    // Trigger Firebase push notification to drivers and system
    dispatchNotification({
      title: `New Driver-to-Driver Ride #${newBooking.bookingId || 'New'}`,
      message: `${serviceType.toUpperCase()} peer trip requested for ${new Date(scheduledStartTime).toLocaleString()}. Tap to view details.`,
      targetAudience: 'Drivers',
      type: 'Booking',
      data: {
        bookingId: String(newBooking._id),
        serviceType: String(serviceType),
        tripType: String(tripType),
        packageNote: String(newBooking.packageNote || ""),
        isDriverToDriver: 'true',
      },
      sentBy: 'Driver Peer Booking Engine',
    }).catch((err) => console.warn('[DriverBooking:D2D] Firebase push warning:', err?.message));
    }

    return NextResponse.json(
      {
        success: true,
        message: "Driver-to-Driver booking created successfully",
        booking: newBooking,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Error creating driver-to-driver booking:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/driver/d-to-d-bookings
 * Fetches D-to-D bookings created by or assigned to this driver from DriverBooking
 */
export async function GET(request: Request) {
  try {
    const driverPayload: any = verifyDriver(request);

    if (!driverPayload) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Invalid or missing driver token" },
        { status: 401 }
      );
    }

    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "10", 10);
    const skip = (page - 1) * limit;

    const driverObjectId = new mongoose.Types.ObjectId(driverPayload.id);
    const query: any = {
      isDriverToDriver: true,
      $or: [
        { sourceDriverId: driverObjectId },
        { driverId: driverObjectId }
      ]
    };

    const status = searchParams.get("status") || searchParams.get("bookingStatus");
    if (status) {
      query.bookingStatus = status;
    }

    const serviceType = searchParams.get("serviceType");
    if (serviceType) {
      query.serviceType = serviceType;
    }

    const pipeline: any[] = [
      { $match: query },
      { $sort: { createdAt: -1 } },
      {
        $facet: {
          metadata: [{ $count: "total" }],
          data: [{ $skip: skip }, { $limit: limit }],
        },
      },
    ];

    const result = await DriverBooking.aggregate(pipeline);
    const totalBookings = result[0]?.metadata[0]?.total || 0;
    const bookings = result[0]?.data || [];

    return NextResponse.json(
      {
        success: true,
        data: {
          bookings,
          pagination: {
            total: totalBookings,
            page,
            limit,
            totalPages: Math.ceil(totalBookings / limit) || 1,
          },
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error fetching driver-to-driver bookings:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import DriverBooking from "@/models/driverBooking";
import mongoose from "mongoose";
import DriverPricing from "@/models/driverPricing";
import DriverSubscription from "@/models/driverSubscription";
import Driver from "@/models/driver";
import PaymentConfig from "@/models/paymentConfig";
import ChargesLimits from "@/models/chargesLimits";
import Customer from "@/models/customer";
import crypto from "crypto";
import { verifyUser } from "@/lib/auth";
import { emitNewAvailableRide } from "@/lib/socket";
import { dispatchNotification } from "@/lib/notifications";
import { sendEmail } from "@/lib/mailer";
import { renderDriverBookingConfirmationEmailTemplate } from "@/lib/emailTemplate";
import { generateBookingInvoicePdf } from "@/lib/invoicePdf";

function calculateDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const EARTH_RADIUS_KM = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 100) / 100;
}

export async function POST(request: Request) {
  try {
    const userPayload: any = verifyUser(request);

    if (!userPayload) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Invalid or missing token" },
        { status: 401 }
      );
    }

    const body = await request.json();
    body.userId = userPayload.id;
    console.log("body", body)
    const {
      serviceType,
      tripType,
      scheduledStartTime,
    } = body;

    // Validate required fields
    if (!serviceType || !tripType || !scheduledStartTime) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Missing required fields: serviceType, tripType, and scheduledStartTime are required.",
        },
        { status: 400 }
      );
    }

    // You can add more complex validations here (e.g., if serviceType is 'local', durationHours must exist)
    if (serviceType === "local" && !body.durationHours) {
      return NextResponse.json(
        { success: false, message: "durationHours is required for local service type." },
        { status: 400 }
      );
    }

    if (serviceType === "outstation" && !body.durationDays) {
      return NextResponse.json(
        { success: false, message: "durationDays is required for outstation service type." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // Fetch pricing configuration
    const pricing = await DriverPricing.findOne({});
    if (!pricing) {
      return NextResponse.json(
        { success: false, message: "Pricing configuration not found." },
        { status: 500 }
      );
    }

    let baseAmount = 0;
    let driverFee = 0;

    if (serviceType === "local") {
      const localPricing = pricing.local?.[tripType as "one_way" | "round_trip"];
      if (!localPricing || !localPricing.morningHours || !localPricing.nightHours) {
        return NextResponse.json(
          { success: false, message: "Invalid trip type or missing pricing rules for local service." },
          { status: 400 }
        );
      }

      // Safe IST hour extraction
      let hour: number;
      try {
        const istHourStr = new Intl.DateTimeFormat("en-US", {
          timeZone: "Asia/Kolkata",
          hour: "numeric",
          hour12: false,
        }).format(new Date(scheduledStartTime));
        hour = parseInt(istHourStr, 10);
      } catch {
        hour = new Date(scheduledStartTime).getHours();
      }

      // Parse timeRange e.g., "06:00-18:00"
      const parseTime = (timeStr: string) => parseInt(timeStr.split(":")[0]);
      const timeRange = localPricing.morningHours.timeRange || "06:00-18:00";
      const [morningStart, morningEnd] = timeRange.split("-").map(parseTime);

      const pricingTier =
        hour >= morningStart && hour < morningEnd
          ? localPricing.morningHours
          : localPricing.nightHours;

      const baseTierHours = pricingTier.hours || 1;
      const requestedHours = Number(body.durationHours) || baseTierHours;
      const tierCustomerPrice = Number((pricingTier as any).customerPrice ?? body.baseAmount ?? 0);
      const payoutPct =
        typeof (pricingTier as any).driverPayoutPercentage === "number"
          ? (pricingTier as any).driverPayoutPercentage
          : 80;

      if (requestedHours === baseTierHours) {
        // Exact base package hours
        baseAmount = tierCustomerPrice;
        driverFee =
          typeof (pricingTier as any).driverPayoutPercentage === "number" || tierCustomerPrice > 0
            ? Math.round((baseAmount * payoutPct) / 100)
            : Number((pricingTier as any).driverPrice || 0);
      } else {
        // Pro-rata rate for fewer or extra hours
        const hourlyRateCustomer = tierCustomerPrice / baseTierHours;
        baseAmount = Math.round(hourlyRateCustomer * requestedHours);
        driverFee = Math.round((baseAmount * payoutPct) / 100);
      }

    } else if (serviceType === "outstation") {
      const outstationPricing = pricing.outstation?.[tripType as "one_way" | "round_trip"];
      if (!outstationPricing) {
        return NextResponse.json(
          { success: false, message: "Invalid trip type for outstation service." },
          { status: 400 }
        );
      }

      const dayUnit = outstationPricing.day || 1;
      const daysCount = body.durationDays
        ? Math.max(1, Number(body.durationDays))
        : (body.returnDate && body.scheduledStartTime
          ? Math.max(1, Math.ceil((new Date(body.returnDate).getTime() - new Date(body.scheduledStartTime).getTime()) / (1000 * 60 * 60 * 24)))
          : 1);

      const daysRatio = Math.ceil(daysCount / dayUnit);
      const outstationCustomerPrice = Number((outstationPricing as any).customerPrice ?? body.baseAmount ?? 0);
      const outstationPayoutPct =
        typeof (outstationPricing as any).driverPayoutPercentage === "number"
          ? (outstationPricing as any).driverPayoutPercentage
          : 80;
      baseAmount = outstationCustomerPrice * daysRatio;
      driverFee =
        typeof (outstationPricing as any).driverPayoutPercentage === "number" || outstationCustomerPrice > 0
          ? Math.round((baseAmount * outstationPayoutPct) / 100)
          : Number((outstationPricing as any).driverPrice || 0) * daysRatio;

      // Apply percentage discount when user selects above 1 day
      const discountPercent = Number(
        body.discountPercent ?? (outstationPricing as any).multiDayDiscountPercent ?? 0
      );
      if (daysCount > 1 && (discountPercent > 0 || Number(body.discountAmount) > 0)) {
        const discountAmt =
          discountPercent > 0
            ? Math.round((baseAmount * discountPercent) / 100)
            : Math.round(Number(body.discountAmount) || 0);
        body.discountAmount = discountAmt;
        body.isdiscount = discountAmt > 0;
        baseAmount = Math.max(0, baseAmount - discountAmt);
      } else {
        body.isdiscount = false;
      }

      if ((outstationPricing as any).note) {
        body.packageNote = (outstationPricing as any).note;
      }
    }

    body.pricingId = pricing._id;
    body.baseAmount = baseAmount;
    body.driverFee = driverFee;

    // Validate Payment Gateway availability & signature via PaymentConfig
    const paymentConfig: any = await PaymentConfig.findOne().sort({ updatedAt: -1 }).lean();
    const method = String(body.paymentMethod || "cash").toLowerCase();
    if (method === "razorpay" && paymentConfig && paymentConfig.isEnabled === false) {
      return NextResponse.json(
        { success: false, message: "Razorpay payments are currently disabled." },
        { status: 400 }
      );
    }
    if (method === "cashfree" && paymentConfig && paymentConfig.cashfreeEnabled === false) {
      return NextResponse.json(
        { success: false, message: "Cashfree payments are currently disabled." },
        { status: 400 }
      );
    }

    if (body.razorpayPaymentId) {
      const secret = paymentConfig?.keySecret || process.env.RAZORPAY_KEY_SECRET;
      if (secret && body.razorpayOrderId && body.razorpaySignature) {
        const expected = crypto
          .createHmac("sha256", secret)
          .update(`${body.razorpayOrderId}|${body.razorpayPaymentId}`)
          .digest("hex");
        body.paymentStatus = expected === body.razorpaySignature ? "paid" : "failed";
      } else {
        body.paymentStatus = "paid";
      }
    }

    // Add tax and calculate total using dynamic ChargesLimits.taxConfig
    const chargesLimits: any = await ChargesLimits.findOne().sort({ updatedAt: -1 }).lean();
    const taxCfg = chargesLimits?.taxConfig;
    const taxRate = taxCfg
      ? taxCfg.driverBookingGstEnabled !== false
        ? (Number(taxCfg.driverBookingGstPercentage) || 0) / 100
        : 0
      : 0.05;
    let taxType = body.taxType ?? "exclusive";

    if (taxType === "inclusive") {
      body.totalAmount = baseAmount;
      body.taxAmount = baseAmount - (baseAmount / (1 + taxRate));
      body.baseAmount = baseAmount - body.taxAmount; // Adjust base amount to be pre-tax
    } else {
      // default to exclusive
      body.taxAmount = baseAmount * taxRate;
      body.totalAmount = baseAmount + body.taxAmount;
      body.baseAmount = baseAmount;
    }

    // Generate 4-digit startOtp if not provided
    if (!body.startOtp) {
      body.startOtp = Math.floor(1000 + Math.random() * 9000).toString();
    }

    // Create the booking in the database
    const newBooking = await DriverBooking.create(body);

    // Fetch customer details to broadcast complete ride info to drivers
    const customer = await Customer.findById(userPayload.id).select("firstName lastName phone email custId").lean();

    // Calculate distance (km) between pickup and destination coordinates
    const pCoords: number[] | undefined = newBooking.pickupLocation?.location?.coordinates;
    const dCoords: number[] | undefined = newBooking.dropLocation?.location?.coordinates;
    let pickupToDropDistanceKm = 0;
    if (
      Array.isArray(pCoords) &&
      pCoords.length >= 2 &&
      Array.isArray(dCoords) &&
      dCoords.length >= 2
    ) {
      const [pLng, pLat] = pCoords.map(Number);
      const [dLng, dLat] = dCoords.map(Number);
      if (
        Number.isFinite(pLat) &&
        Number.isFinite(pLng) &&
        Number.isFinite(dLat) &&
        Number.isFinite(dLng) &&
        !(pLat === 0 && pLng === 0) &&
        !(dLat === 0 && dLng === 0)
      ) {
        pickupToDropDistanceKm = calculateDistanceKm(pLat, pLng, dLat, dLng);
      }
    }
    const SocketPayload = {
      _id: newBooking._id,
      bookingId: newBooking.bookingId,
      serviceType: newBooking.serviceType,
      tripType: newBooking.tripType,
      scheduledStartTime: newBooking.scheduledStartTime,
      durationHours: newBooking.durationHours,
      durationDays: newBooking.durationDays,
      pickupLocation: newBooking.pickupLocation,
      dropLocation: newBooking.dropLocation,
      vehicleType: newBooking.vehicleType,
      driverReturnOption: newBooking.driverReturnOption || [],
      baseAmount: newBooking.baseAmount,
      totalAmount: newBooking.totalAmount,
      estimatedDistance: newBooking.estimatedDistance || pickupToDropDistanceKm || 0,
      isKmBased: (newBooking.estimatedDistance && newBooking.estimatedDistance > 0) || (newBooking.extraKmAmount && newBooking.extraKmAmount > 0) || false,
      distanceKm: newBooking.estimatedDistance || pickupToDropDistanceKm || 0,
      pickupToDropDistanceKm,
      bookingStatus: newBooking.bookingStatus,
      packageNote: newBooking.packageNote || "",
      userDetails: customer || null,
      createdAt: newBooking.createdAt,
    }
    console.log("socket payload", SocketPayload)
    const isCashOrPaid =
      method === "cash" ||
      newBooking.paymentStatus === "paid" ||
      newBooking.paymentStatus === "completed";

    if (isCashOrPaid) {
    // Broadcast in real-time to all connected drivers
    emitNewAvailableRide({
      ...SocketPayload
    });
    // Trigger Firebase push notification ONLY to subscribed drivers
    try {
      const subscribedDriverIds = await DriverSubscription.find({
        subscriptionStatus: "Active",
        expiryDate: { $gt: new Date() },
      }).distinct("driverId");

      if (subscribedDriverIds.length > 0) {
        const subscribedDrivers = await Driver.find({
          _id: { $in: subscribedDriverIds },
          fcmToken: { $exists: true, $ne: "" },
        })
          .select("fcmToken")
          .lean();

        const subscribedTokens = subscribedDrivers
          .map((d: any) => d.fcmToken)
          .filter(Boolean) as string[];

        if (subscribedTokens.length > 0) {
          dispatchNotification({
            title: `New Booking Request #${newBooking.bookingId || 'New'}`,
            message: `${serviceType.toUpperCase()} trip requested for ${new Date(scheduledStartTime).toLocaleString()}. Tap to view details.`,
            targetAudience: 'Drivers',
            targetType: 'token',
            tokens: subscribedTokens,
            type: 'Booking',
            data: {
              bookingId: String(newBooking._id),
              serviceType: String(serviceType),
              tripType: String(tripType),
              packageNote: String(newBooking.packageNote || ""),
            },
            sentBy: 'System Booking Engine',
          }).catch((err) => console.warn('[DriverBooking] Firebase push warning (Drivers):', err?.message));
        }
      }
    } catch (subNotifErr: any) {
      console.warn('[DriverBooking] Subscribed driver lookup warning:', subNotifErr?.message);
    }
    }

    dispatchNotification({
      title: `New Booking Confirmed #${newBooking.bookingId || 'New'}`,
      message: `${serviceType.toUpperCase()} (${tripType}) booked by ${(customer as any)?.firstName || 'Customer'
        } for ${new Date(scheduledStartTime).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}.`,
      targetAudience: 'Admin',
      type: 'Booking',
      data: {
        bookingId: String(newBooking._id),
        bookingCode: String(newBooking.bookingId || newBooking._id),
        serviceType: String(serviceType),
        tripType: String(tripType),
      },
      sentBy: 'System Booking Engine',
    }).catch((err) => console.warn('[DriverBooking] Firebase push warning (Admin):', err?.message));

    // Send booking confirmation email using EmailSetting SMTP credentials
    const recipientEmail = (customer as any)?.email || body.customerEmail;
    if (recipientEmail) {
      const customerName = [
        (customer as any)?.firstName,
        (customer as any)?.lastName,
      ]
        .filter(Boolean)
        .join(" ");
      const bookingCode = String(newBooking.bookingId || newBooking._id);
      const formattedTime = new Date(newBooking.scheduledStartTime).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        dateStyle: "medium",
        timeStyle: "short",
      });
      const durationLabel =
        newBooking.serviceType === "outstation"
          ? `${newBooking.durationDays || 1} Day(s)`
          : `${newBooking.durationHours || 1} Hour(s)`;
      const vehicleInfo = [
        newBooking.vehicleType,
        newBooking.transmission,
        newBooking.vehicleNumber ? `(${newBooking.vehicleNumber})` : "",
      ]
        .filter(Boolean)
        .join(" ");

      const html = renderDriverBookingConfirmationEmailTemplate({
        customerName: customerName || undefined,
        bookingId: bookingCode,
        serviceType: String(newBooking.serviceType),
        tripType: String(newBooking.tripType),
        scheduledStartTime: `${formattedTime} IST`,
        durationLabel,
        pickupAddress: newBooking.pickupLocation?.address || "Scheduled Pickup",
        dropAddress: newBooking.dropLocation?.address || undefined,
        vehicleInfo: vehicleInfo || undefined,
        startOtp: newBooking.startOtp,
        totalAmount: typeof newBooking.totalAmount === "number" ? newBooking.totalAmount : undefined,
      });

      generateBookingInvoicePdf({
        bookingId: bookingCode,
        customerName: customerName || "Valued Customer",
        customerPhone: (customer as any)?.phone || undefined,
        customerEmail: String(recipientEmail),
        serviceType: String(newBooking.serviceType),
        tripType: String(newBooking.tripType),
        scheduledStartTime: `${formattedTime} IST`,
        durationLabel,
        pickupAddress: newBooking.pickupLocation?.address || "Scheduled Pickup",
        dropAddress: newBooking.dropLocation?.address || undefined,
        vehicleInfo: vehicleInfo || undefined,
        baseAmount: Number(newBooking.baseAmount || 0),
        taxAmount: Number(newBooking.taxAmount || 0),
        discountAmount: Number(newBooking.discountAmount || 0),
        totalAmount: Number(newBooking.totalAmount || 0),
        paymentMethod: newBooking.paymentMethod || undefined,
      })
        .then((pdfBuffer) =>
          sendEmail({
            to: String(recipientEmail),
            subject: `DRIVONIX Booking #${bookingCode} Confirmed`,
            html,
            attachments: [
              {
                filename: `DRIVONIX-Invoice-${bookingCode}.pdf`,
                content: pdfBuffer,
                contentType: "application/pdf",
              },
            ],
          }),
        )
        .catch((err) => console.warn("[DriverBooking] Confirmation email warning:", err?.message));
    }

    return NextResponse.json(
      {
        success: true,
        message: "Driver booking created successfully",
        booking: newBooking,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Error creating driver booking:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  try {
    const userPayload: any = verifyUser(request);

    if (!userPayload) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Invalid or missing token" },
        { status: 401 }
      );
    }

    await connectToDatabase();

    const { searchParams } = new URL(request.url);

    // Pagination
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.max(1, parseInt(searchParams.get("limit") || "10", 10) || 10);
    const skip = (page - 1) * limit;

    // Build Query
    // Aggregation pipelines do not auto-cast strings to ObjectIds, so we must manually cast it
    const query: any = {
      userId: mongoose.Types.ObjectId.isValid(userPayload.id)
        ? new mongoose.Types.ObjectId(userPayload.id)
        : userPayload.id
    };
    const andConditions: any[] = [];

    // Status Filter (all, active, upcoming, completed, cancelled, pending, bookingStatus, or bookingMode)
    const rawStatus = (searchParams.get("bookingStatus") || searchParams.get("status") || "").trim().toLowerCase();
    if (rawStatus && rawStatus !== "all") {
      if (rawStatus === "completed" || rawStatus === "trip_completed") {
        andConditions.push({ bookingStatus: "trip_completed" });
      } else if (rawStatus === "cancelled" || rawStatus === "canceled") {
        andConditions.push({ bookingStatus: "cancelled" });
      } else if (rawStatus === "active" || rawStatus === "ongoing") {
        andConditions.push({
          bookingStatus: {
            $in: ["driver_assigned", "driver_arriving", "driver_arrived", "trip_started", "confirmed"],
          },
        });
      } else if (rawStatus === "upcoming") {
        andConditions.push({
          bookingStatus: {
            $in: ["pending", "confirmed", "driver_assigned"],
          },
        });
      } else if (rawStatus === "scheduled" || rawStatus === "instant") {
        andConditions.push({ bookingMode: rawStatus });
      } else if (rawStatus.includes(",")) {
        const list = rawStatus.split(",").map((s) => s.trim()).filter(Boolean);
        if (list.length > 0) {
          andConditions.push({ bookingStatus: { $in: list } });
        }
      } else {
        andConditions.push({
          $or: [{ bookingStatus: rawStatus }, { bookingMode: rawStatus }],
        });
      }
    }

    // Date Range Filter (based on createdAt or scheduledStartTime)
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    // Search (e.g., searching by serviceType, tripType, or booking ID if applicable)
    const search = searchParams.get("search");
    if (search) {
      andConditions.push({
        $or: [
          { serviceType: { $regex: search, $options: "i" } },
          { tripType: { $regex: search, $options: "i" } },
        ]
      });
    }

    if (andConditions.length > 0) {
      query.$and = andConditions;
    }

    // Aggregation pipeline for bookings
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
            totalPages: Math.ceil(totalBookings / limit),
          },
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error fetching driver bookings:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

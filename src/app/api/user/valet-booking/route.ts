import { NextRequest, NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import ValetBooking from "@/models/valetBooking";
import DriverPricing from "@/models/driverPricing";
import PaymentConfig from "@/models/paymentConfig";
import ChargesLimits from "@/models/chargesLimits";
import crypto from "crypto";
import Customer from "@/models/customer";
import Admin from "@/models/admin";
import Transaction from "@/models/transaction";
import EmailSetting from "@/models/emailSetting";
import { verifyUser } from "@/lib/auth";
import { dispatchNotification } from "@/lib/notifications";
import { sendEmail } from "@/lib/mailer";
import { renderValetBookingConfirmationEmailTemplate } from "@/lib/emailTemplate";
import { generateBookingInvoicePdf } from "@/lib/invoicePdf";

/**
 * POST /api/user/valet-booking
 * Create a new Valet Parking Booking from customer side.
 */
export async function POST(req: NextRequest) {
  try {
    const userPayload: any = verifyUser(req);
    if (!userPayload) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Invalid or missing user token" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const {
      eventName,
      eventType,
      eventDate,
      startTime,
      endTime,
      hours,
      person,
      location,
      venueName,
      specialInstructions,
      paymentMethod,
    } = body;

    // Validate required fields
    if (!eventName || !eventDate || !location) {
      return NextResponse.json(
        {
          success: false,
          message: "Missing required fields: eventName, eventDate, and location are required.",
        },
        { status: 400 }
      );
    }

    // Validate location structure
    if (!location.address) {
      return NextResponse.json(
        { success: false, message: "location.address is required." },
        { status: 400 }
      );
    }

    const coordinates = Array.isArray(location.coordinates) && location.coordinates.length === 2
      ? location.coordinates
      : [77.5946, 12.9716]; // Default fallback coordinates (Indiranagar / Bengaluru)

    const numHours = Number(hours) || 4;
    const numPerson = Number(person) || 1;

    await connectToDatabase();

    // Check pricing config in DB
    const pricingConfig = await DriverPricing.findOne({});
    const valetPriceConf = pricingConfig?.valletparking;

    const basePersonPrice = valetPriceConf?.customerprice || 600;
    const baseDriverPayout = valetPriceConf?.driverprice || 480;
    const standardHours = valetPriceConf?.hours || 4;
    const standardPersons = valetPriceConf?.person || 1;

    // Calculate rates per person-hour
    const pricePerPersonPerHour = basePersonPrice / (standardHours * standardPersons || 1);
    const driverPayoutPerPersonPerHour = baseDriverPayout / (standardHours * standardPersons || 1);

    // Validate Payment Gateway availability & signature via PaymentConfig
    const paymentConfig: any = await PaymentConfig.findOne().sort({ updatedAt: -1 }).lean();
    const method = String(paymentMethod || "online").toLowerCase();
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

    let resolvedPaymentStatus: "pending" | "paid" | "failed" = "pending";
    if (body.razorpayPaymentId) {
      const secret = paymentConfig?.keySecret || process.env.RAZORPAY_KEY_SECRET;
      if (secret && body.razorpayOrderId && body.razorpaySignature) {
        const expected = crypto
          .createHmac("sha256", secret)
          .update(`${body.razorpayOrderId}|${body.razorpayPaymentId}`)
          .digest("hex");
        resolvedPaymentStatus = expected === body.razorpaySignature ? "paid" : "failed";
      } else {
        resolvedPaymentStatus = "paid";
      }
    }

    const chargesLimits: any = await ChargesLimits.findOne().sort({ updatedAt: -1 }).lean();
    const taxCfg = chargesLimits?.taxConfig;
    const taxRate = taxCfg
      ? taxCfg.valetParkingGstEnabled !== false
        ? (Number(taxCfg.valetParkingGstPercentage) || 0) / 100
        : 0
      : 0.18;

    const calculatedCustomerPrice = Math.round(pricePerPersonPerHour * numPerson * numHours);
    const calculatedDriverPayout = Math.round(driverPayoutPerPersonPerHour * numPerson * numHours);
    const taxAmount = Math.round(calculatedCustomerPrice * taxRate);
    const totalAmount = calculatedCustomerPrice + taxAmount;
    const platformCommission = Math.max(0, calculatedCustomerPrice - calculatedDriverPayout);

    // Create Valet Booking document
    const newBooking = await ValetBooking.create({
      userId: userPayload.id,
      eventName: eventName.trim(),
      eventType: eventType || "general",
      eventDate: new Date(eventDate),
      startTime: startTime || "18:00",
      endTime: endTime || "22:00",
      hours: numHours,
      person: numPerson,
      location: {
        type: "Point",
        coordinates,
        address: location.address.trim(),
      },
      address: body.address ? body.address.trim() : location.address.trim(),
      venueName: venueName || "",
      specialInstructions: specialInstructions || "",
      pricing: {
        customerPrice: calculatedCustomerPrice,
        driverPrice: calculatedDriverPayout,
        taxAmount,
        totalAmount,
        staffPayoutTotal: calculatedDriverPayout,
        platformCommission,
      },
      paymentStatus: resolvedPaymentStatus,
      paymentMethod: paymentMethod || "online",
      status: "new_request",
    });

    // Fetch customer details for transaction and email notifications
    const customer: any = await Customer.findById(userPayload.id)
      .select("firstName lastName phone email custId")
      .lean();
    const customerFullName =
      [customer?.firstName, customer?.lastName].filter(Boolean).join(" ") || "Customer";

    // Log transaction in transactions collection
    try {
      await Transaction.create({
        bookingId: newBooking._id,
        customerId: userPayload.id,
        serviceType: "Valet Parking",
        customerOrDriverName: customerFullName,
        planName: `${newBooking.bookingId || "VALET"}: ${eventName.trim()}`,
        amount: totalAmount,
        method: paymentMethod || "online",
        payoutAmount: calculatedDriverPayout,
        platformCommission,
        status: "Pending",
      });
    } catch (txnErr: any) {
      console.warn("[ValetBooking] Transaction log notice:", txnErr?.message);
    }

    // Send push notification to Admin
    dispatchNotification({
      title: `New Valet Booking Request #${newBooking.bookingId || "New"}`,
      message: `Event "${eventName}" on ${new Date(eventDate).toLocaleDateString()} (${startTime || "18:00"} - ${endTime || "22:00"}). Requested staff: ${numPerson}. Tap to review and assign staff.`,
      targetAudience: "Admin",
      type: "Booking",
      data: {
        bookingId: String(newBooking._id),
        bookingCode: String(newBooking.bookingId || ""),
        eventName: String(eventName),
        serviceType: "valet_parking",
        personCount: String(numPerson),
        hours: String(numHours),
        url: `/admin/valet-parking?bookingId=${newBooking._id}`,
      },
      sentBy: "Customer Booking Engine",
    }).catch((err) => console.warn("[ValetBooking] Admin push notification warning:", err?.message));

    // Send Valet confirmation + PDF invoice email to both Customer and Admin
    const valetCode = String(newBooking.bookingId || newBooking._id);
    const eventDateStr = new Date(eventDate).toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    const eventDateTime = `${eventDateStr} (${startTime || "18:00"} - ${endTime || "22:00"})`;
    const venueDisplay = venueName
      ? `${venueName}, ${location.address.trim()}`
      : location.address.trim();

    const valetEmailHtml = renderValetBookingConfirmationEmailTemplate({
      customerName: customerFullName,
      bookingId: valetCode,
      eventType: `${eventName.trim()} (${eventType || "Event"})`,
      eventDateTime,
      venueAddress: venueDisplay,
      valetStaffCount: numPerson,
      durationHours: numHours,
      supervisorIncluded: true,
      totalAmount,
    });

    (async () => {
      const pdfBuffer = await generateBookingInvoicePdf({
        bookingId: valetCode,
        customerName: customerFullName,
        customerPhone: customer?.phone || undefined,
        customerEmail: customer?.email || body.email || undefined,
        serviceType: "valet",
        tripType: eventType || "Event Valet",
        scheduledStartTime: eventDateTime,
        durationLabel: `${numHours} Hours · ${numPerson} Valets`,
        pickupAddress: venueDisplay,
        baseAmount: calculatedCustomerPrice,
        taxAmount,
        totalAmount,
        paymentMethod: paymentMethod || "online",
      });

      const attachments = [
        {
          filename: `DRIVONIX-Valet-Invoice-${valetCode}.pdf`,
          content: pdfBuffer,
          contentType: "application/pdf",
        },
      ];

      const customerEmail = customer?.email || body.email;
      if (customerEmail) {
        sendEmail({
          to: String(customerEmail),
          subject: `DRIVONIX Event Valet #${valetCode} Confirmed`,
          html: valetEmailHtml,
          attachments,
        }).catch((err) => console.warn("[ValetBooking] Customer email warning:", err?.message));
      }

      const [admins, emailSetting] = await Promise.all([
        Admin.find({ status: { $ne: false }, email: { $exists: true, $ne: "" } }).select("email").lean(),
        EmailSetting.findOne().sort({ updatedAt: -1 }).select("fromEmail").lean(),
      ]);
      const adminEmails = new Set<string>();
      for (const a of admins) {
        if ((a as any).email) adminEmails.add(String((a as any).email).trim().toLowerCase());
      }
      if (emailSetting?.fromEmail) adminEmails.add(String(emailSetting.fromEmail).trim().toLowerCase());
      adminEmails.add("drivonix2@gmail.com");

      await Promise.all(
        Array.from(adminEmails).map((to) =>
          sendEmail({
            to,
            subject: `New Event Valet #${valetCode} — ${eventName.trim()}`,
            html: valetEmailHtml,
            attachments,
          }).catch((err) => console.warn("[ValetBooking] Admin email warning:", err?.message)),
        ),
      );
    })().catch((err) => console.warn("[ValetBooking] Email dispatch warning:", err?.message));

    return NextResponse.json(
      {
        success: true,
        message: "Valet parking booking created successfully",
        data: newBooking,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Error creating user valet booking:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/user/valet-booking
 * List user's valet parking bookings.
 */
export async function GET(req: NextRequest) {
  try {
    const userPayload: any = verifyUser(req);
    if (!userPayload) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Invalid or missing user token" },
        { status: 401 }
      );
    }

    await connectToDatabase();

    const url = new URL(req.url);
    const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10));
    const limit = Math.max(1, parseInt(url.searchParams.get("limit") || "10", 10));
    const skip = (page - 1) * limit;

    const query: any = { userId: userPayload.id };
    const status = url.searchParams.get("status");
    if (status && status !== "All" && status !== "all") {
      const normalizedStatus = status.toLowerCase().trim();
      if (normalizedStatus === "pending" || normalizedStatus === "new_request") {
        query.status = {
          $in: [
            "new_request",
            "pending_assignment",
            "partially_assigned",
            "fully_assigned",
            "in_progress",
            "pending",
            "Pending",
          ],
        };
      } else {
        query.status = status;
      }
    }

    const bookings = await ValetBooking.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await ValetBooking.countDocuments(query);

    return NextResponse.json(
      {
        success: true,
        data: bookings,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit) || 1,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error fetching user valet bookings:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import DriverBooking from "@/models/driverBooking";
import DriverPricing from "@/models/driverPricing";
import CancellationPolicy from "@/models/cancellationPolicy";
import PaymentConfig from "@/models/paymentConfig";
import Customer from "@/models/customer";
import { verifyDriver } from "@/lib/auth";
import { dispatchNotification } from "@/lib/notifications";
import { processReferralReward } from "@/lib/referral";
import { uploadFile } from "@/lib/uploadFile";
import { emitTripStatusUpdate } from "@/lib/socket";
import { settleCompletedBookingToDriverWallet } from "@/lib/driverWallet";
import mongoose from "mongoose";

const MAX_GPS_ACCURACY_METERS = 150;
const MAX_LOCATION_AGE_MS = 2 * 60 * 1000; // 2 minutes
const MAX_FUTURE_SKEW_MS = 30 * 1000; // 30 seconds
const MAX_PICKUP_ARRIVAL_RADIUS_METERS = 500; // 1 kilometer allowance

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Calculates great-circle distance in meters between two WGS84 coordinates. */
function calculateDistanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const EARTH_RADIUS_M = 6371000;
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_M * c);
}

function parseLocationTimestampMs(raw: unknown): number | null {
  if (raw === undefined || raw === null || raw === "") return null;
  if (typeof raw === "number" && Number.isFinite(raw)) {
    // Support both epoch seconds and epoch milliseconds
    return raw < 1e12 ? raw * 1000 : raw;
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (/^\d+(\.\d+)?$/.test(trimmed)) {
      const num = Number(trimmed);
      return num < 1e12 ? num * 1000 : num;
    }
    const parsed = Date.parse(trimmed);
    return Number.isNaN(parsed) ? null : parsed;
  }
  return null;
}

/**
 * POST or PATCH /api/driver/bookings/trip-status
 * 
 * Request body:
 * {
 *   "bookingId": "BKG-123456" or Mongo ObjectId (required),
 *   "action": "reached" | "start" | "end" (required),
 *   "latitude": 17.4921, "longitude": 78.3936 (required when action is "reached"),
 *   "accuracy": 18.5, "locationTimestamp": "2026-12-16T07:00:00.000Z" (required when action is "reached"),
 *   "otp": "1234" (required when action is "start"),
 *   "actualDistance": 25.5 (optional when action is "end")
 * }
 * 
 * Handles:
 * - action: "reached" -> Validates ownership, accepted status, GPS coords/accuracy/timestamp/mock & pickup radius, then updates status to "driver_arrived"
 * - action: "start"   -> Validates OTP, then updates status to "trip_started" & sets tripStartedAt
 * - action: "end"     -> Updates status to "trip_completed" & sets tripCompletedAt & actualDistance
 */
async function handleTripStatusUpdate(request: Request) {
  try {
    const driverPayload: any = verifyDriver(request);

    if (!driverPayload) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Invalid or missing driver token" },
        { status: 401 }
      );
    }



    await connectToDatabase();

    const contentType = request.headers.get("content-type") || "";
    let body: Record<string, any> = {};
    let uploadedPhotoFile: File | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      formData.forEach((value, key) => {
        if (value instanceof File) {
          console.log("[trip-status] formData file:", {
            key,
            name: value.name,
            size: value.size,
            type: value.type,
          });
          if (value.size > 0 && !uploadedPhotoFile) {
            uploadedPhotoFile = value;
          }
        } else {
          body[key] = value;
        }
      });
    } else {
      body = await request.json().catch(() => ({}));
    }

    const { bookingId, id, action, otp, startOtp, actualDistance } = body;
    console.log("payload", body);
    console.log("[trip-status] image check:", {
      contentType,
      hasFile: Boolean(uploadedPhotoFile),
      fileInfo: uploadedPhotoFile
        ? {
            name: (uploadedPhotoFile as File).name,
            size: (uploadedPhotoFile as File).size,
            type: (uploadedPhotoFile as File).type,
          }
        : null,
      bodyImageFields: {
        startTripPhoto: body.startTripPhoto,
        startImage: body.startImage,
        endTripPhoto: body.endTripPhoto,
        endImage: body.endImage,
        photo: body.photo,
        image: body.image,
      },
    });
    const targetBookingIdentifier = bookingId || id;
    if (!targetBookingIdentifier) {
      return NextResponse.json(
        {
          success: false,
          message: "bookingId is required",
        },
        { status: 400 }
      );
    }

    if (!action) {
      return NextResponse.json(
        {
          success: false,
          message: "Action is required. Allowed values: 'reached', 'start', 'end'",
        },
        { status: 400 }
      );
    }

    const normalizedAction = action.toString().toLowerCase().trim();
    let extraTimeCharge = 0;
    const driverObjectId = new mongoose.Types.ObjectId(driverPayload.id);

    // Find the booking assigned to this driver
    const booking = await DriverBooking.findOne({
      driverId: driverObjectId,
      $or: [
        { _id: mongoose.Types.ObjectId.isValid(targetBookingIdentifier) ? new mongoose.Types.ObjectId(targetBookingIdentifier) : null },
        { bookingId: targetBookingIdentifier },
      ],
    });

    if (!booking) {
      return NextResponse.json(
        { success: false, message: "Booking not found or not assigned to this driver" },
        { status: 404 }
      );
    }

    // ─────────────────────────────────────────────────────────────
    // ACTION 1: REACHED (Driver arrived at pickup location)
    // ─────────────────────────────────────────────────────────────
    if (normalizedAction === "reached" || normalizedAction === "arrived") {
      // 2. Verify booking status is ACCEPTED (driver_assigned or driver_arriving)
      if (booking.bookingStatus === "driver_arrived") {
        return NextResponse.json(
          { success: false, message: "Driver arrival has already been recorded" },
          { status: 400 }
        );
      }
      if (!["driver_assigned", "driver_arriving"].includes(booking.bookingStatus || "")) {
        return NextResponse.json(
          {
            success: false,
            message: `Cannot mark reached from current status '${booking.bookingStatus}'. Booking must be accepted (driver_assigned).`,
          },
          { status: 400 }
        );
      }

      // 3. Validate driver GPS coordinates
      const rawLat = body.latitude ?? body.lat;
      const rawLng = body.longitude ?? body.lng;
      const driverLat = Number(rawLat);
      const driverLng = Number(rawLng);

      if (
        rawLat === undefined ||
        rawLng === undefined ||
        !Number.isFinite(driverLat) ||
        !Number.isFinite(driverLng) ||
        driverLat < -90 ||
        driverLat > 90 ||
        driverLng < -180 ||
        driverLng > 180 ||
        (driverLat === 0 && driverLng === 0)
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "Valid driver GPS coordinates (latitude and longitude) are required to mark reached.",
          },
          { status: 400 }
        );
      }

      // 4. Validate GPS accuracy and location timestamp when provided
      const rawAccuracy = body.accuracy ?? body.gpsAccuracy;
      let gpsAccuracy: number | null = null;
      if (rawAccuracy !== undefined && rawAccuracy !== null && rawAccuracy !== "") {
        gpsAccuracy = Number(rawAccuracy);
        if (!Number.isFinite(gpsAccuracy) || gpsAccuracy < 0 || gpsAccuracy > MAX_GPS_ACCURACY_METERS) {
          return NextResponse.json(
            {
              success: false,
              message: `GPS accuracy must be within ${MAX_GPS_ACCURACY_METERS} meters (received: ${rawAccuracy}).`,
            },
            { status: 400 }
          );
        }
      }

      const rawLocationTs = body.locationTimestamp ?? body.timestamp ?? body.recordedAt;
      if (rawLocationTs !== undefined && rawLocationTs !== null && rawLocationTs !== "") {
        const locationTsMs = parseLocationTimestampMs(rawLocationTs);
        const nowMs = Date.now();
        if (!locationTsMs || locationTsMs > nowMs + MAX_FUTURE_SKEW_MS || nowMs - locationTsMs > MAX_LOCATION_AGE_MS) {
          return NextResponse.json(
            {
              success: false,
              message: "GPS location timestamp is stale or invalid. Please refresh your location and try again.",
            },
            { status: 400 }
          );
        }
      }

      // 5. Calculate distance on the backend (Haversine) against pickup coordinates
      const pickupCoords: number[] | undefined = booking.pickupLocation?.location?.coordinates;
      if (
        !Array.isArray(pickupCoords) ||
        pickupCoords.length < 2 ||
        !Number.isFinite(Number(pickupCoords[0])) ||
        !Number.isFinite(Number(pickupCoords[1])) ||
        (Number(pickupCoords[0]) === 0 && Number(pickupCoords[1]) === 0)
      ) {
        return NextResponse.json(
          { success: false, message: "Pickup GPS coordinates are not configured for this booking." },
          { status: 400 }
        );
      }

      const [pickupLng, pickupLat] = pickupCoords.map(Number);
      const distanceMeters = calculateDistanceMeters(driverLat, driverLng, pickupLat, pickupLng);

      if (distanceMeters > MAX_PICKUP_ARRIVAL_RADIUS_METERS) {
        return NextResponse.json(
          {
            success: false,
            message: `You are ${distanceMeters}m away from the pickup location. Must be within ${MAX_PICKUP_ARRIVAL_RADIUS_METERS}m to mark reached.`,
            data: {
              distanceMeters,
              allowedRadiusMeters: MAX_PICKUP_ARRIVAL_RADIUS_METERS,
            },
          },
          { status: 400 }
        );
      }

      // 6. Update booking status only after all validations succeed
      booking.bookingStatus = "driver_arrived";
      booking.driverArrivedAt = new Date();
      await booking.save();

      // Determine payableAmount & generate Razorpay QR if cash/unpaid or online overtime
      const payableAmount =
        booking.paymentStatus !== "paid"
          ? Math.round(Number(booking.totalAmount) || 0)
          : extraTimeCharge > 0
          ? Math.round(extraTimeCharge)
          : 0;

      const showQrCode = payableAmount > 0;
      if (!showQrCode) {
        booking.bookingStatus = "trip_completed";
        await booking.save();
      } else {
        // Keep ride open until QR/cash payment is confirmed
        booking.bookingStatus = "trip_started";
        await booking.save();
      }
      let qrCodeId: string | null = null;
      let qrCodeUrl: string | null = null;

      if (showQrCode) {
        try {
          const paymentConfig: any = await PaymentConfig.findOne().sort({ updatedAt: -1 }).lean();
          const keyId = paymentConfig?.keyId || process.env.RAZORPAY_KEY_ID;
          const keySecret = paymentConfig?.keySecret || process.env.RAZORPAY_KEY_SECRET;

          if (keyId && keySecret && paymentConfig?.isEnabled !== false) {
            const authHeader = "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64");
            const qrRes = await fetch("https://api.razorpay.com/v1/payments/qr_codes", {
              method: "POST",
              headers: {
                Authorization: authHeader,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                type: "upi_qr",
                name: `Ride ${booking.bookingId}`,
                usage: "single_use",
                fixed_amount: true,
                payment_amount: payableAmount * 100,
                close_by: Math.floor(Date.now() / 1000) + 7200,
                description: `Payment for booking ${booking.bookingId}`,
                notes: {
                  bookingId: String(booking.bookingId),
                },
              }),
            });
            const qrJson = await qrRes.json().catch(() => null);
            if (qrRes.ok && qrJson?.id) {
              qrCodeId = qrJson.id;
              qrCodeUrl = qrJson.image_url || null;
            } else {
              console.warn("Razorpay QR API error:", qrRes.status, JSON.stringify(qrJson));
            }
          }
        } catch (qrErr: any) {
          console.warn("Could not generate Razorpay QR code:", qrErr?.message);
        }

        // Fallback to direct UPI QR string if Razorpay QR API was unavailable
        if (!qrCodeUrl) {
          const merchantUpiId = process.env.MERCHANT_UPI_ID || "drivonix@upi";
          const merchantName = encodeURIComponent("Drivonix");
          const txnId = `RIDE_${booking.bookingId}_${Date.now().toString().slice(-4)}`;
          qrCodeId = txnId;
          qrCodeUrl = `upi://pay?pa=${merchantUpiId}&pn=${merchantName}&tr=${txnId}&am=${payableAmount.toFixed(2)}&cu=INR`;
        }
      }

      // Process referral rewards if user or driver reached requiredBookings / requiredTrips
      processReferralReward(booking.userId, "user").catch(() => {});
      processReferralReward(booking.driverId, "driver").catch(() => {});
 
      emitTripStatusUpdate(booking.bookingId || "", String(booking._id), "driver_arrived", {
        userId: booking.userId ? String(booking.userId) : null,
        driverId: booking.driverId ? String(booking.driverId) : null,
        driverArrivedAt: booking.driverArrivedAt,
        distanceMeters,
      });

      // Notify customer that driver has arrived
      try {
        const customer = await Customer.findById(booking.userId).select("fcmToken firstName");
        await dispatchNotification({
          title: "Driver Has Arrived! 🚗",
          message: `Your driver has arrived at the pickup location. Share OTP ${booking.startOtp || ""} to start the ride.`,
          targetAudience: "Customers",
          token: customer?.fcmToken || undefined,
          type: "Booking",
          data: {
            bookingId: booking.bookingId,
            status: "driver_arrived",
            startOtp: booking.startOtp || "",
          },
        });
      } catch (notifErr: any) {
        console.warn("Could not dispatch push notification for reached:", notifErr?.message);
      }

      return NextResponse.json(
        {
          success: true,
          message: "Status updated to reached (driver arrived)",
          data: {
            bookingId: booking.bookingId,
            bookingStatus: booking.bookingStatus,
            distanceMeters,
            gpsAccuracyMeters: gpsAccuracy,
          },
        },
        { status: 200 }
      );
    }

    // ─────────────────────────────────────────────────────────────
    // ACTION 2: START (Validate OTP then start trip)
    // ─────────────────────────────────────────────────────────────
    if (normalizedAction === "start" || normalizedAction === "start_trip") {
      if (booking.bookingStatus === "trip_completed") {
        return NextResponse.json(
          { success: false, message: "Trip is already completed" },
          { status: 400 }
        );
      }
      if (booking.bookingStatus === "trip_started") {
        return NextResponse.json(
          { success: false, message: "Trip has already been started" },
          { status: 400 }
        );
      }
      if (!["driver_arrived", "driver_assigned", "driver_arriving"].includes(booking.bookingStatus || "")) {
        return NextResponse.json(
          {
            success: false,
            message: `Cannot start trip from current status '${booking.bookingStatus}'.`,
          },
          { status: 400 }
        );
      }

      const rawOtp = otp ?? startOtp ?? body.start_otp;
      const inputOtp = rawOtp !== undefined && rawOtp !== null ? String(rawOtp).trim() : "";
      if (!inputOtp) {
        return NextResponse.json(
          {
            success: false,
            message: "Start OTP is required to start the ride",
          },
          { status: 400 }
        );
      }

      const expectedOtp = (booking.startOtp || "").toString().trim();
      if (!expectedOtp || inputOtp !== expectedOtp) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid OTP. Please enter the correct start OTP.",
          },
          { status: 400 }
        );
      }

      // Require start trip photo before starting the trip
      let resolvedStartPhoto: string | undefined;
      if (uploadedPhotoFile) {
        resolvedStartPhoto = await uploadFile(uploadedPhotoFile);
      } else {
        const rawStartPhoto = body.startTripPhoto ?? body.startImage ?? body.photo ?? body.image;
        if (typeof rawStartPhoto === "string" && rawStartPhoto.trim()) {
          resolvedStartPhoto = rawStartPhoto.trim();
        }
      }
      if (!resolvedStartPhoto) {
        return NextResponse.json(
          {
            success: false,
            message: "Start trip photo is required to start the ride.",
          },
          { status: 400 }
        );
      }

      booking.bookingStatus = "trip_started";
      const startedAt = new Date();
      booking.tripStartedAt = startedAt;
      booking.startTripPhoto = resolvedStartPhoto;
      booking.startTripPhotoTime = startedAt;
      console.log("[trip-status] saved startTripPhoto:", resolvedStartPhoto);

      let waitingMinutes = 0;
      let waitingCharge = 0;
      if (booking.driverArrivedAt) {
        waitingMinutes = Math.max(
          0,
          Math.floor((startedAt.getTime() - new Date(booking.driverArrivedAt).getTime()) / 60000)
        );
        try {
          const policy: any = await CancellationPolicy.findOne().sort({ updatedAt: -1 }).lean();
          const waitCfg = policy?.waitingConfig || {
            freeWaitTimeMinutes: 10,
            chargePerMinute: 3,
          };
          if (waitingMinutes > (waitCfg.freeWaitTimeMinutes || 0)) {
            const extraWaitMinutes = waitingMinutes - (waitCfg.freeWaitTimeMinutes || 0);
            waitingCharge = Math.round(extraWaitMinutes * (waitCfg.chargePerMinute || 0));
            booking.totalAmount = Math.round((Number(booking.totalAmount) || 0) + waitingCharge);
          }
        } catch (waitErr: any) {
          console.warn("Could not calculate waiting charge:", waitErr?.message);
        }
      }

      await booking.save();

      // Determine payableAmount & generate Razorpay QR if cash/unpaid or online overtime
      const payableAmount =
        booking.paymentStatus !== "paid"
          ? Math.round(Number(booking.totalAmount) || 0)
          : extraTimeCharge > 0
          ? Math.round(extraTimeCharge)
          : 0;

      const showQrCode = payableAmount > 0;
      if (!showQrCode) {
        booking.bookingStatus = "trip_completed";
        await booking.save();
      } else {
        // Keep ride open until QR/cash payment is confirmed
        booking.bookingStatus = "trip_started";
        await booking.save();
      }
      let qrCodeId: string | null = null;
      let qrCodeUrl: string | null = null;

      if (showQrCode) {
        try {
          const paymentConfig: any = await PaymentConfig.findOne().sort({ updatedAt: -1 }).lean();
          const keyId = paymentConfig?.keyId || process.env.RAZORPAY_KEY_ID;
          const keySecret = paymentConfig?.keySecret || process.env.RAZORPAY_KEY_SECRET;

          if (keyId && keySecret && paymentConfig?.isEnabled !== false) {
            const authHeader = "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64");
            const qrRes = await fetch("https://api.razorpay.com/v1/payments/qr_codes", {
              method: "POST",
              headers: {
                Authorization: authHeader,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                type: "upi_qr",
                name: `Ride ${booking.bookingId}`,
                usage: "single_use",
                fixed_amount: true,
                payment_amount: payableAmount * 100,
                close_by: Math.floor(Date.now() / 1000) + 7200,
                description: `Payment for booking ${booking.bookingId}`,
                notes: {
                  bookingId: String(booking.bookingId),
                },
              }),
            });
            const qrJson = await qrRes.json().catch(() => null);
            if (qrRes.ok && qrJson?.id) {
              qrCodeId = qrJson.id;
              qrCodeUrl = qrJson.image_url || null;
            } else {
              console.warn("Razorpay QR API error:", qrRes.status, JSON.stringify(qrJson));
            }
          }
        } catch (qrErr: any) {
          console.warn("Could not generate Razorpay QR code:", qrErr?.message);
        }

        // Fallback to direct UPI QR string if Razorpay QR API was unavailable
        if (!qrCodeUrl) {
          const merchantUpiId = process.env.MERCHANT_UPI_ID || "drivonix@upi";
          const merchantName = encodeURIComponent("Drivonix");
          const txnId = `RIDE_${booking.bookingId}_${Date.now().toString().slice(-4)}`;
          qrCodeId = txnId;
          qrCodeUrl = `upi://pay?pa=${merchantUpiId}&pn=${merchantName}&tr=${txnId}&am=${payableAmount.toFixed(2)}&cu=INR`;
        }
      }

      // Process referral rewards if user or driver reached requiredBookings / requiredTrips
      processReferralReward(booking.userId, "user").catch(() => {});
      processReferralReward(booking.driverId, "driver").catch(() => {});

      emitTripStatusUpdate(booking.bookingId || "", String(booking._id), "trip_started", {
        userId: booking.userId ? String(booking.userId) : null,
        driverId: booking.driverId ? String(booking.driverId) : null,
        tripStartedAt: booking.tripStartedAt,
        startTripPhoto: booking.startTripPhoto || null,
        startTripPhotoTime: booking.startTripPhotoTime || null,
        waitingMinutes,
        waitingCharge,
        totalAmount: booking.totalAmount,
      });

      // Notify customer that trip has started
      try {
        const customer = await Customer.findById(booking.userId).select("fcmToken firstName");
        await dispatchNotification({
          title: "Trip Started! 🟢",
          message: `Your ride ${booking.bookingId} has started. Have a safe journey!`,
          targetAudience: "Customers",
          token: customer?.fcmToken || undefined,
          type: "Booking",
          data: {
            bookingId: booking.bookingId,
            status: "trip_started",
            tripStartedAt: booking.tripStartedAt.toISOString(),
          },
        });
      } catch (notifErr: any) {
        console.warn("Could not dispatch push notification for start trip:", notifErr?.message);
      }

      return NextResponse.json(
        {
          success: true,
          message: "OTP verified. Booking has been started!",
          data: {
            bookingId: booking.bookingId,
            bookingStatus: booking.bookingStatus,
            tripStartedAt: booking.tripStartedAt,
            startTripPhoto: booking.startTripPhoto || null,
            startTripPhotoTime: booking.startTripPhotoTime || null,
            waitingMinutes,
            waitingCharge,
            totalAmount: booking.totalAmount,
          },
        },
        { status: 200 }
      );
    }

    // ─────────────────────────────────────────────────────────────
    // ACTION 3: END (Complete the trip)
    // ─────────────────────────────────────────────────────────────
    if (normalizedAction === "end" || normalizedAction === "complete" || normalizedAction === "end_trip") {
      if (booking.bookingStatus === "trip_completed") {
        return NextResponse.json(
          { success: false, message: "Trip is already marked as completed" },
          { status: 400 }
        );
      }

      booking.bookingStatus = "trip_completed";
      const endTime = new Date();
      booking.tripCompletedAt = endTime;

      // Save end trip photo if uploaded as file or passed as URL/string
      let resolvedEndPhoto: string | undefined;
      if (uploadedPhotoFile) {
        resolvedEndPhoto = await uploadFile(uploadedPhotoFile);
      } else {
        const rawEndPhoto = body.endTripPhoto ?? body.endImage ?? body.photo ?? body.image;
        if (typeof rawEndPhoto === "string" && rawEndPhoto.trim()) {
          resolvedEndPhoto = rawEndPhoto.trim();
        }
      }
      if (resolvedEndPhoto) {
        booking.endTripPhoto = resolvedEndPhoto;
        booking.endTripPhotoTime = endTime;
      }

      if (actualDistance !== undefined && actualDistance !== null) {
        booking.actualDistance = Number(actualDistance) || 0;
      }

      // Calculate elapsed time (seconds & hours)
      const startTime = booking.tripStartedAt ? new Date(booking.tripStartedAt) : endTime;
      const totalSeconds = Math.max(
        0,
        Math.floor((endTime.getTime() - startTime.getTime()) / 1000)
      );
      const actualHours = Number((totalSeconds / 3600).toFixed(2));

      // Check if trip exceeded allowed hours (default 1 hour = 3600s, or booked durationHours)
      const allowedHours = Number(booking.durationHours) > 0 ? Number(booking.durationHours) : 1;
      const allowedSeconds = allowedHours * 3600;
      let extraSeconds = 0;
      let extraTimeCharge = 0;

      if (totalSeconds > allowedSeconds) {
        extraSeconds = totalSeconds - allowedSeconds;
        try {
          const pricing: any = booking.pricingId
            ? await DriverPricing.findById(booking.pricingId).lean()
            : await DriverPricing.findOne().sort({ createdAt: -1 }).lean();

          if (pricing) {
            let tier: any = null;
            if (booking.serviceType === "local") {
              const localGroup = pricing.local?.[booking.tripType || "one_way"];
              tier = localGroup?.morningHours?.perSecondChargeEnabled
                ? localGroup.morningHours
                : localGroup?.nightHours?.perSecondChargeEnabled
                  ? localGroup.nightHours
                  : localGroup?.morningHours || localGroup?.nightHours;
            } else if (booking.serviceType === "outstation") {
              tier = pricing.outstation?.[booking.tripType || "one_way"];
            }

            if (tier?.perSecondChargeEnabled && Number(tier?.perSecondCharge) > 0) {
              extraTimeCharge = Math.round(extraSeconds * Number(tier.perSecondCharge) * 100) / 100;
            } else {
              // Pro-rata fallback based on booked hourly rate
              const baseAmt = Number(booking.baseAmount || booking.totalAmount || 0);
              const hourlyRate = baseAmt / allowedHours;
              extraTimeCharge = Math.round(hourlyRate * (extraSeconds / 3600));
            }

            if (extraTimeCharge > 0) {
              booking.totalAmount = Math.round((Number(booking.totalAmount) || 0) + extraTimeCharge);
              const baseAmt = Number(booking.baseAmount || 0);
              const driverRatio =
                baseAmt > 0 && Number(booking.driverFee) > 0
                  ? Number(booking.driverFee) / baseAmt
                  : 0.8;
              booking.driverFee = Math.round(
                (Number(booking.driverFee) || 0) + extraTimeCharge * driverRatio
              );
            }
          }
        } catch (pricingErr: any) {
          console.warn("Could not calculate per-second extra charge:", pricingErr?.message);
        }
      }

      await booking.save();

      // Determine payableAmount & generate Razorpay QR if cash/unpaid or online overtime
      const payableAmount =
        booking.paymentStatus !== "paid"
          ? Math.round(Number(booking.totalAmount) || 0)
          : extraTimeCharge > 0
          ? Math.round(extraTimeCharge)
          : 0;

      const showQrCode = payableAmount > 0;
      if (!showQrCode) {
        booking.bookingStatus = "trip_completed";
        await booking.save();
      } else {
        // Keep ride open until QR/cash payment is confirmed
        booking.bookingStatus = "trip_started";
        await booking.save();
      }
      let qrCodeId: string | null = null;
      let qrCodeUrl: string | null = null;

      if (showQrCode) {
        try {
          const paymentConfig: any = await PaymentConfig.findOne().sort({ updatedAt: -1 }).lean();
          const keyId = paymentConfig?.keyId || process.env.RAZORPAY_KEY_ID;
          const keySecret = paymentConfig?.keySecret || process.env.RAZORPAY_KEY_SECRET;

          if (keyId && keySecret && paymentConfig?.isEnabled !== false) {
            const authHeader = "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64");
            const qrRes = await fetch("https://api.razorpay.com/v1/payments/qr_codes", {
              method: "POST",
              headers: {
                Authorization: authHeader,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                type: "upi_qr",
                name: `Ride ${booking.bookingId}`,
                usage: "single_use",
                fixed_amount: true,
                payment_amount: payableAmount * 100,
                close_by: Math.floor(Date.now() / 1000) + 7200,
                description: `Payment for booking ${booking.bookingId}`,
                notes: {
                  bookingId: String(booking.bookingId),
                },
              }),
            });
            const qrJson = await qrRes.json().catch(() => null);
            if (qrRes.ok && qrJson?.id) {
              qrCodeId = qrJson.id;
              qrCodeUrl = qrJson.image_url || null;
            } else {
              console.warn("Razorpay QR API error:", qrRes.status, JSON.stringify(qrJson));
            }
          }
        } catch (qrErr: any) {
          console.warn("Could not generate Razorpay QR code:", qrErr?.message);
        }

        // Fallback to direct UPI QR string if Razorpay QR API was unavailable
        if (!qrCodeUrl) {
          const merchantUpiId = process.env.MERCHANT_UPI_ID || "drivonix@upi";
          const merchantName = encodeURIComponent("Drivonix");
          const txnId = `RIDE_${booking.bookingId}_${Date.now().toString().slice(-4)}`;
          qrCodeId = txnId;
          qrCodeUrl = `upi://pay?pa=${merchantUpiId}&pn=${merchantName}&tr=${txnId}&am=${payableAmount.toFixed(2)}&cu=INR`;
        }
      }

      // Process referral rewards if user or driver reached requiredBookings / requiredTrips
      processReferralReward(booking.userId, "user").catch(() => {});
      processReferralReward(booking.driverId, "driver").catch(() => {});

      // Settle ride earning / commission into Driver Wallet Ledger
      let walletSettlement: any = null;
      try {
        walletSettlement = await settleCompletedBookingToDriverWallet(booking);
      } catch (walletErr: any) {
        console.warn("[TripEnd] Driver wallet settlement warning:", walletErr?.message);
      }

      // Emit Socket.io event so customer app & admin panel update in real time
      emitTripStatusUpdate(booking.bookingId || "", String(booking._id), "trip_completed", {
        userId: booking.userId ? String(booking.userId) : null,
        driverId: booking.driverId ? String(booking.driverId) : null,
        tripStartedAt: booking.tripStartedAt,
        tripCompletedAt: booking.tripCompletedAt,
        endTripPhoto: booking.endTripPhoto || null,
        endTripPhotoTime: booking.endTripPhotoTime || null,
        actualDistance: booking.actualDistance,
        totalSeconds,
        actualHours,
        extraSeconds,
        extraTimeCharge,
        totalAmount: booking.totalAmount,
        showQrCode,
        payableAmount,
        qrCodeId,
        qrCodeUrl,
      });

      // Notify customer that trip has completed
      try {
        const customer = await Customer.findById(booking.userId).select("fcmToken firstName");
        await dispatchNotification({
          title: "Trip Completed! 🏁",
          message: `Your ride ${booking.bookingId} has been successfully completed. Thank you for riding with us!`,
          targetAudience: "Customers",
          token: customer?.fcmToken || undefined,
          type: "Booking",
          data: {
            bookingId: booking.bookingId,
            status: "trip_completed",
            tripCompletedAt: booking.tripCompletedAt.toISOString(),
            totalAmount: String(booking.totalAmount || 0),
          },
        });
      } catch (notifErr: any) {
        console.warn("Could not dispatch push notification for end trip:", notifErr?.message);
      }

      return NextResponse.json(
        {
          success: true,
          message: "Trip completed successfully!",
          data: {
            bookingId: booking.bookingId,
            bookingStatus: booking.bookingStatus,
            tripStartedAt: booking.tripStartedAt,
            tripCompletedAt: booking.tripCompletedAt,
            endTripPhoto: booking.endTripPhoto || null,
            endTripPhotoTime: booking.endTripPhotoTime || null,
            actualDistance: booking.actualDistance,
            totalSeconds,
            actualHours,
            extraSeconds,
            extraTimeCharge,
            totalAmount: booking.totalAmount,
            walletSettlement: walletSettlement
              ? {
                  scenario: walletSettlement.scenario || null,
                  balanceAfter: walletSettlement.balanceAfter ?? null,
                  alreadySettled: Boolean(walletSettlement.alreadySettled),
                }
              : null,
          },
        },
        { status: 200 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: `Invalid action '${action}'. Allowed actions: 'reached', 'start', 'end'`,
      },
      { status: 400 }
    );
  } catch (error: any) {
    console.error("Error in trip-status API:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  return handleTripStatusUpdate(request);
}

export async function PATCH(request: Request) {
  return handleTripStatusUpdate(request);
}

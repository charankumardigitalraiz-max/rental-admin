import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import DriverBooking from "@/models/driverBooking";
import DriverPricing from "@/models/driverPricing";
import { verifyDriver } from "@/lib/auth";

export const dynamic = "force-dynamic";

const DEFAULT_LOCAL_RADIUS_METERS = 30000;

function toRadians(deg: number): number {
    return (deg * Math.PI) / 180;
}

/** Calculates straight-line (Haversine) distance in meters between two WGS84 coordinates. */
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

/**
 * POST /api/driver/bookings/check-radius
 *
 * Called periodically by the driver app (every 5-10 seconds) during an active trip.
 * Checks straight-line distance (in meters) from the original pickup coordinates against
 * the admin-configured `distanceLimit` in DriverPricing (treated as meters, default 30000m).
 * Once crossed with valid GPS accuracy, upgrades the booking to `serviceType: "outstation"`
 * and preserves that classification for the rest of the trip.
 *
 * Body:
 * {
 *   "bookingId": "BKG-210421" or Mongo ObjectId (required),
 *   "latitude": 17.7521 (required),
 *   "longitude": 78.6136 (required)
 * }
 */
export async function POST(request: Request) {
    try {
        const driverPayload: any = verifyDriver(request);
        if (!driverPayload?.id) {
            return NextResponse.json(
                { success: false, message: "Unauthorized: Invalid or missing driver token" },
                { status: 401 }
            );
        }

        const body = await request.json().catch(() => ({}));
        const targetBookingIdentifier = body.bookingId || body.id;
        console.log("gps tracking body", body)

        if (!targetBookingIdentifier) {
            return NextResponse.json(
                { success: false, message: "bookingId is required" },
                { status: 400 }
            );
        }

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
                { success: false, message: "Valid GPS coordinates (latitude and longitude) are required." },
                { status: 400 }
            );
        }

        await connectToDatabase();

        const driverObjectId = new mongoose.Types.ObjectId(driverPayload.id);
        const booking = await DriverBooking.findOne({
            driverId: driverObjectId,
            $or: [
                {
                    _id: mongoose.Types.ObjectId.isValid(targetBookingIdentifier)
                        ? new mongoose.Types.ObjectId(targetBookingIdentifier)
                        : null,
                },
                { bookingId: targetBookingIdentifier },
            ],
        });

        if (!booking) {
            return NextResponse.json(
                { success: false, message: "Booking not found or not assigned to this driver" },
                { status: 404 }
            );
        }

        const pricing: any = booking.pricingId
            ? await DriverPricing.findById(booking.pricingId).lean()
            : await DriverPricing.findOne().sort({ updatedAt: -1 }).lean();

        if (booking.bookingStatus !== "trip_started") {
            return NextResponse.json(
                {
                    success: false,
                    message: `Radius check is only active during 'trip_started' (current status: '${booking.bookingStatus}').`,
                },
                { status: 400 }
            );
        }

        const pickupCoords: number[] | undefined = booking.pickupLocation?.location?.coordinates;
        if (
            !Array.isArray(pickupCoords) ||
            pickupCoords.length < 2 ||
            !Number.isFinite(Number(pickupCoords[0])) ||
            !Number.isFinite(Number(pickupCoords[1])) ||
            (Number(pickupCoords[0]) === 0 && Number(pickupCoords[1]) === 0)
        ) {
            return NextResponse.json(
                { success: false, message: "Original pickup GPS coordinates are not set for this booking." },
                { status: 400 }
            );
        }

        const tripGroup = pricing?.local?.[booking.tripType || "one_way"] || pricing?.local?.one_way;
        const rawDistanceLimit =
            Number(tripGroup?.morningHours?.distanceLimit) > 0
                ? Number(tripGroup.morningHours.distanceLimit)
                : Number(tripGroup?.nightHours?.distanceLimit) > 0
                    ? Number(tripGroup.nightHours.distanceLimit)
                    : Number(pricing?.local?.one_way?.morningHours?.distanceLimit) || 0;

        const localStationRadiusMeters =
            rawDistanceLimit > 0 ? rawDistanceLimit : DEFAULT_LOCAL_RADIUS_METERS;

        const [pickupLng, pickupLat] = pickupCoords.map(Number);
        const distanceMeters = calculateDistanceMeters(pickupLat, pickupLng, driverLat, driverLng);
        const distanceKm = Math.round((distanceMeters / 1000) * 100) / 100;

        // Keep existing outstation classification once converted
        if (booking.serviceType === "outstation") {
            const responsePayload = {
                success: true,
                message: "Booking is already classified as outstation",
                data: {
                    bookingId: booking.bookingId,
                    serviceType: booking.serviceType,
                    distanceMeters,
                    distanceKm,
                    localStationRadiusMeters,
                    crossedRadius: distanceMeters > localStationRadiusMeters,
                    convertedNow: false,
                },
            };
            console.log("[check-radius] response:", responsePayload);
            return NextResponse.json(responsePayload, { status: 200 });
        }

        let convertedNow = false;
        if (distanceMeters > localStationRadiusMeters) {
            booking.serviceType = "outstation";
            if (!booking.durationDays || booking.durationDays < 1) {
                booking.durationDays = 1;
            }
            await booking.save();
            convertedNow = true;
        }
        const responsePayload = {
            success: true,
            message: convertedNow
                ? `Driver crossed ${localStationRadiusMeters}m (${distanceMeters}m from pickup). Booking updated to outstation.`
                : `Within local station radius (${distanceMeters}m / ${localStationRadiusMeters}m).`,
            data: {
                bookingId: booking.bookingId,
                serviceType: booking.serviceType,
                distanceMeters,
                distanceKm,
                localStationRadiusMeters,
                crossedRadius: distanceMeters > localStationRadiusMeters,
                convertedNow,
            },
        };
        console.log("[check-radius] response:", responsePayload);
        return NextResponse.json(responsePayload, { status: 200 });
    } catch (error: any) {
        console.error("Error checking local station radius:", error);
        return NextResponse.json(
            { success: false, message: error?.message || "Internal server error" },
            { status: 500 }
        );
    }
}

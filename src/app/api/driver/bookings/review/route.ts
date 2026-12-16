import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import DriverBooking from "@/models/driverBooking";
import BookingReview from "@/models/bookingReview";
import { verifyDriver } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * POST /api/driver/bookings/review
 *
 * Allows an authenticated driver to submit a review/rating after completing a ride.
 * Body:
 * {
 *   "bookingId": "BKG-123456" or Mongo ObjectId (required),
 *   "rating": 5 (required, 1..5),
 *   "comment": "Polite customer, smooth trip" (optional, alias: "review"),
 *   "tags": ["Polite", "On Time"] (optional)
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
        const rawRating = body.rating;
        const rawComment = body.comment ?? body.review ?? "";
        const rawTags = Array.isArray(body.tags)
            ? body.tags.map((t: unknown) => String(t).trim()).filter(Boolean)
            : [];

        if (!targetBookingIdentifier) {
            return NextResponse.json(
                { success: false, message: "bookingId is required" },
                { status: 400 }
            );
        }

        const rating = Number(rawRating);
        if (rawRating === undefined || rawRating === null || !Number.isFinite(rating) || rating < 1 || rating > 5) {
            return NextResponse.json(
                { success: false, message: "rating must be a number between 1 and 5" },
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

        if (booking.bookingStatus !== "trip_completed") {
            return NextResponse.json(
                {
                    success: false,
                    message: `Reviews can only be submitted after trip completion (current status: '${booking.bookingStatus}').`,
                },
                { status: 400 }
            );
        }

        const existingReview = await BookingReview.findOne({
            bookingId: booking._id,
            reviewerRole: "driver",
        }).lean();

        if (existingReview || booking.isDriverRated) {
            return NextResponse.json(
                { success: false, message: "You have already submitted a review for this booking." },
                { status: 400 }
            );
        }

        const review = await BookingReview.create({
            bookingId: booking._id,
            bookingCode: booking.bookingId || "",
            reviewerRole: "driver",
            driverId: driverObjectId,
            userId: booking.userId || null,
            rating: Math.round(rating * 10) / 10,
            comment: String(rawComment).trim(),
            tags: rawTags,
        });

        booking.isDriverRated = true;
        await booking.save();

        return NextResponse.json(
            {
                success: true,
                message: "Review submitted successfully",
                data: {
                    reviewId: review._id,
                    bookingId: booking.bookingId,
                    rating: review.rating,
                    comment: review.comment,
                    tags: review.tags,
                    isDriverRated: booking.isDriverRated,
                    createdAt: review.createdAt,
                },
            },
            { status: 201 }
        );
    } catch (error: any) {
        if (error?.code === 11000) {
            return NextResponse.json(
                { success: false, message: "You have already submitted a review for this booking." },
                { status: 400 }
            );
        }
        console.error("Error submitting driver booking review:", error);
        return NextResponse.json(
            { success: false, message: error?.message || "Internal server error" },
            { status: 500 }
        );
    }
}

/**
 * GET /api/driver/bookings/review?bookingId=BKG-123456
 *
 * Fetches the driver's review for a specific booking or all reviews submitted by the driver.
 */
export async function GET(request: Request) {
    try {
        const driverPayload: any = verifyDriver(request);
        if (!driverPayload?.id) {
            return NextResponse.json(
                { success: false, message: "Unauthorized: Invalid or missing driver token" },
                { status: 401 }
            );
        }

        await connectToDatabase();

        const url = new URL(request.url);
        const targetBookingIdentifier = url.searchParams.get("bookingId") || url.searchParams.get("id");
        const driverObjectId = new mongoose.Types.ObjectId(driverPayload.id);

        if (targetBookingIdentifier) {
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
            })
                .select("_id bookingId isDriverRated isUserRated bookingStatus")
                .lean();

            if (!booking) {
                return NextResponse.json(
                    { success: false, message: "Booking not found or not assigned to this driver" },
                    { status: 404 }
                );
            }

            const review = await BookingReview.findOne({
                bookingId: (booking as any)._id,
                reviewerRole: "driver",
            }).lean();

            return NextResponse.json(
                {
                    success: true,
                    data: review || null,
                    meta: {
                        bookingId: (booking as any).bookingId,
                        isDriverRated: Boolean((booking as any).isDriverRated),
                        isUserRated: Boolean((booking as any).isUserRated),
                        bookingStatus: (booking as any).bookingStatus,
                    },
                },
                { status: 200 }
            );
        }

        const page = Math.max(1, Number(url.searchParams.get("page") || 1));
        const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit") || 20)));
        const skip = (page - 1) * limit;

        const [reviews, total] = await Promise.all([
            BookingReview.find({ driverId: driverObjectId, reviewerRole: "driver" })
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            BookingReview.countDocuments({ driverId: driverObjectId, reviewerRole: "driver" }),
        ]);

        return NextResponse.json(
            {
                success: true,
                data: reviews,
                pagination: {
                    total,
                    page,
                    limit,
                    totalPages: Math.ceil(total / limit),
                },
            },
            { status: 200 }
        );
    } catch (error: any) {
        console.error("Error fetching driver booking reviews:", error);
        return NextResponse.json(
            { success: false, message: error?.message || "Internal server error" },
            { status: 500 }
        );
    }
}

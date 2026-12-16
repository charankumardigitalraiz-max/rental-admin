import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import DriverBooking from "@/models/driverBooking";
import BookingReview from "@/models/bookingReview";
import Driver from "@/models/driver";
import { verifyUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * POST /api/driver/bookings/review
 *
 * Allows an authenticated customer/user to submit a review/rating for a completed ride.
 * Body:
 * {
 *   "bookingId": "BKG-123456" or Mongo ObjectId (required),
 *   "rating": 5 (required, 1..5),
 *   "comment": "Polite driver, smooth trip" (optional, alias: "review"),
 *   "tags": ["Polite", "On Time"] (optional)
 * }
 */
export async function POST(request: Request) {
    try {
        const userPayload: any = verifyUser(request);
        if (!userPayload?.id) {
            return NextResponse.json(
                { success: false, message: "Unauthorized: Invalid or missing user token" },
                { status: 401 }
            );
        }

        const body = await request.json().catch(() => ({}));
        const rawBookingIdentifier = body.bookingId || body.id;
        const targetBookingIdentifier = rawBookingIdentifier ? String(rawBookingIdentifier).trim() : "";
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

        const userObjectId = new mongoose.Types.ObjectId(userPayload.id);
        const booking = await DriverBooking.findOne({
            userId: { $in: [userObjectId, String(userPayload.id)] },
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
                { success: false, message: "Booking not found or does not belong to this user" },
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
            reviewerRole: "user",
        }).lean();

        if (existingReview || booking.isUserRated) {
            return NextResponse.json(
                { success: false, message: "You have already submitted a review for this booking." },
                { status: 400 }
            );
        }

        const review = await BookingReview.create({
            bookingId: booking._id,
            bookingCode: booking.bookingId || "",
            reviewerRole: "user",
            driverId: booking.driverId || null,
            userId: userObjectId,
            rating: Math.round(rating * 10) / 10,
            comment: String(rawComment).trim(),
            tags: rawTags,
        });

        booking.isUserRated = true;
        await booking.save();

        // Recalculate and update the driver's average rating
        if (booking.driverId) {
            try {
                const stats = await BookingReview.aggregate([
                    { $match: { driverId: booking.driverId, reviewerRole: "user" } },
                    { $group: { _id: null, avgRating: { $avg: "$rating" } } },
                ]);
                if (stats.length > 0 && typeof stats[0].avgRating === "number") {
                    const roundedAvg = Math.round(stats[0].avgRating * 10) / 10;
                    await Driver.findByIdAndUpdate(booking.driverId, { rating: roundedAvg });
                }
            } catch (ratingErr: any) {
                console.warn("Could not update driver average rating:", ratingErr?.message);
            }
        }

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
                    isUserRated: booking.isUserRated,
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
        console.error("Error submitting user booking review:", error);
        return NextResponse.json(
            { success: false, message: error?.message || "Internal server error" },
            { status: 500 }
        );
    }
}

/**
 * GET /api/driver/bookings/review?bookingId=BKG-123456
 *
 * Fetches the authenticated user's review for a specific booking or all reviews submitted by the user.
 */
export async function GET(request: Request) {
    try {
        const userPayload: any = verifyUser(request);
        if (!userPayload?.id) {
            return NextResponse.json(
                { success: false, message: "Unauthorized: Invalid or missing user token" },
                { status: 401 }
            );
        }

        await connectToDatabase();

        const url = new URL(request.url);
        const rawGetBookingId = url.searchParams.get("bookingId") || url.searchParams.get("id");
        const targetBookingIdentifier = rawGetBookingId ? rawGetBookingId.trim() : "";
        const userObjectId = new mongoose.Types.ObjectId(userPayload.id);

        if (targetBookingIdentifier) {
            const booking = await DriverBooking.findOne({
                userId: { $in: [userObjectId, String(userPayload.id)] },
                $or: [
                    {
                        _id: mongoose.Types.ObjectId.isValid(targetBookingIdentifier)
                            ? new mongoose.Types.ObjectId(targetBookingIdentifier)
                            : null,
                    },
                    { bookingId: targetBookingIdentifier },
                ],
            })
                .select("_id bookingId isUserRated isDriverRated bookingStatus")
                .lean();

            if (!booking) {
                return NextResponse.json(
                    { success: false, message: "Booking not found or does not belong to this user" },
                    { status: 404 }
                );
            }

            const review = await BookingReview.findOne({
                bookingId: (booking as any)._id,
                reviewerRole: "user",
            }).lean();

            return NextResponse.json(
                {
                    success: true,
                    data: review || null,
                    meta: {
                        bookingId: (booking as any).bookingId,
                        isUserRated: Boolean((booking as any).isUserRated),
                        isDriverRated: Boolean((booking as any).isDriverRated),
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
            BookingReview.find({ userId: userObjectId, reviewerRole: "user" })
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            BookingReview.countDocuments({ userId: userObjectId, reviewerRole: "user" }),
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
        console.error("Error fetching user booking reviews:", error);
        return NextResponse.json(
            { success: false, message: error?.message || "Internal server error" },
            { status: 500 }
        );
    }
}

import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import DriverBooking from "@/models/driverBooking";
import DriverBookingHistory from "@/models/driverBookingHistory";
import DriverSubscription from "@/models/driverSubscription";
import Customer from "@/models/customer";
import Driver from "@/models/driver";
// import DriverSubscription from "@/models/driverSubscription";
import { verifyDriver } from "@/lib/auth";
import mongoose from "mongoose";

/**
 * GET /api/driver/available-rides
 * Dedicated endpoint for drivers to view available rides to be accepted.
 * Includes both standard user Driver Bookings and peer Driver-to-Driver Bookings.
 *
 * Query parameters:
 *  - pricingType: "km" | "hourly" | "outstation" (filters by pricing/distance model)
 *  - serviceType: "local" | "outstation"
 *  - tripType: "one_way" | "round_trip"
 *  - rideCategory: "all" | "user" | "d2d" (optional filter between user rides and peer d2d rides)
 *  - page, limit: pagination
 */
export async function GET(request: Request) {
  try {

    console.log("request", request)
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

    // Available rides condition:
    // 1. Not yet assigned to any driver
    // 2. Not rejected by this driver
    // 3. Not created by this driver (if it is a D-to-D booking, don't show the requester their own ride)
    // 4. In pending or confirmed bookingStatus
    // 5. scheduledStartTime has not expired
    const now = new Date();
    const localCutoff = new Date(now.getTime() + 2 * 60 * 60 * 1000); // 2 hours before start
    const outstationCutoff = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 1 day before start
    const driverObjectId = new mongoose.Types.ObjectId(driverPayload.id);

    // Auto-cancel unaccepted bookings past their cutoff (2h before for local, 24h before for outstation)
    await DriverBooking.updateMany(
      {
        bookingStatus: { $in: ["pending", "confirmed"] },
        $or: [{ driverId: null }, { driverId: { $exists: false } }],
        $and: [
          {
            $or: [
              { serviceType: "local", scheduledStartTime: { $lte: localCutoff } },
              { serviceType: "outstation", scheduledStartTime: { $lte: outstationCutoff } },
            ],
          },
        ],
      },
      {
        $set: {
          bookingStatus: "cancelled",
          cancelledBy: "system",
          cancellationReason: "No driver accepted before cutoff time",
          cancelledAt: now,
        },
      }
    );

    // Only subscribed drivers with an active subscription can view/receive available rides
    const activeSubscription = await DriverSubscription.findOne({
      driverId: driverObjectId,
      status: "active",
      endDate: { $gt: now },
    }).lean();

    if (!activeSubscription) {
      return NextResponse.json(
        {
          success: true,
          message: "Active subscription required to view available rides.",
          subscriptionRequired: true,
          data: {
            rides: [],
            pagination: {
              total: 0,
              page,
              limit,
              totalPages: 1,
            },
          },
        },
        { status: 200 }
      );
    }

    // Auto-cancel unaccepted bookings whose scheduledStartTime has passed
    await DriverBooking.updateMany(
      {
        bookingStatus: { $in: ["pending", "confirmed"] },
        $or: [{ driverId: null }, { driverId: { $exists: false } }],
        scheduledStartTime: { $lte: now },
      },
      {
        $set: {
          bookingStatus: "cancelled",
          cancelledBy: "system",
          cancellationReason: "No driver accepted the booking",
          cancelledAt: now,
        },
      }
    );

    // Exclude rides already rejected by this driver in DriverBookingHistory
    const rejectedHistory = await DriverBookingHistory.find({
      driverId: driverObjectId,
      status: "rejected",
    })
      .select("bookingId")
      .lean();
    const rejectedBookingIds = rejectedHistory.map((h: any) => h.bookingId);

    const query: any = {
      bookingStatus: { $in: ["pending", "confirmed"] },
      $or: [{ driverId: null }, { driverId: { $exists: false } }],
      ...(rejectedBookingIds.length > 0 ? { _id: { $nin: rejectedBookingIds } } : {}),
      scheduledStartTime: { $gt: now },
      // Exclude rides where this driver is the source/initiating driver
      sourceDriverId: { $ne: driverObjectId },
      // Exclude unpaid online bookings until payment is verified
      $and: [
        {
          $or: [
            { paymentMethod: "cash" },
            { paymentStatus: { $in: ["paid", "completed"] } },
          ],
        },
      ],
    };

    // Filter by ride category (all / user / d2d)
    const rideCategory = searchParams.get("rideCategory")?.toLowerCase();
    if (rideCategory === "d2d" || rideCategory === "driver") {
      query.isDriverToDriver = true;
    } else if (rideCategory === "user" || rideCategory === "customer") {
      query.$or = [
        { isDriverToDriver: false },
        { isDriverToDriver: { $exists: false } },
      ];
    }

    // Filter by pricing type:
    // "km": rides that have estimatedDistance > 0 or extraKmAmount
    // "hourly": local rides based on durationHours
    // "outstation": outstation rides based on durationDays
    const pricingType = searchParams.get("pricingType")?.toLowerCase();
    if (pricingType === "km") {
      query.$and = [
        ...(query.$and || []),
        {
          $or: [
            { estimatedDistance: { $gt: 0 } },
            { actualDistance: { $gt: 0 } },
            { extraKmAmount: { $gt: 0 } },
          ],
        },
      ];
    } else if (pricingType === "hourly" || pricingType === "time") {
      query.serviceType = "local";
      query.durationHours = { $gt: 0 };
    } else if (pricingType === "outstation") {
      query.serviceType = "outstation";
    }

    // Filter by serviceType (local | outstation)
    const serviceType = searchParams.get("serviceType");
    if (serviceType) {
      query.serviceType = serviceType;
    }

    // Filter by tripType (one_way | round_trip)
    const tripType = searchParams.get("tripType");
    if (tripType) {
      query.tripType = tripType;
    }

    const pipeline: any[] = [
      { $match: query },
      { $sort: { createdAt: -1 } },
      // Lookup Customer details (for user bookings)
      {
        $lookup: {
          from: "customers",
          localField: "userId",
          foreignField: "_id",
          as: "userDetails",
          pipeline: [
            {
              $project: {
                firstName: 1,
                lastName: 1,
                phone: 1,
                email: 1,
                custId: 1,
              },
            },
          ],
        },
      },
      // Lookup Source Driver details (for D-to-D bookings)
      {
        $lookup: {
          from: "drivers",
          localField: "sourceDriverId",
          foreignField: "_id",
          as: "sourceDriverDetails",
          pipeline: [
            {
              $project: {
                firstName: 1,
                lastName: 1,
                phone: 1,
                email: 1,
                driverId: 1,
                avatar: 1,
              },
            },
          ],
        },
      },
      {
        $addFields: {
          userDetails: {
            $cond: [
              { $gt: [{ $size: "$userDetails" }, 0] },
              { $arrayElemAt: ["$userDetails", 0] },
              {
                $cond: [
                  { $gt: [{ $size: "$sourceDriverDetails" }, 0] },
                  {
                    $let: {
                      vars: { s: { $arrayElemAt: ["$sourceDriverDetails", 0] } },
                      in: {
                        firstName: "$$s.firstName",
                        lastName: "$$s.lastName",
                        phone: "$$s.phone",
                        email: "$$s.email",
                        custId: "$$s.driverId",
                      },
                    },
                  },
                  null,
                ],
              },
            ],
          },
          sourceDriverDetails: { $arrayElemAt: ["$sourceDriverDetails", 0] },
          isKmBased: {
            $or: [
              { $gt: [{ $ifNull: ["$estimatedDistance", 0] }, 0] },
              { $gt: [{ $ifNull: ["$extraKmAmount", 0] }, 0] },
            ],
          },
          distanceKm: { $ifNull: ["$estimatedDistance", 0] },
        },
      },
      {
        $facet: {
          metadata: [{ $count: "total" }],
          data: [{ $skip: skip }, { $limit: limit }],
        },
      },
    ];

    const [result, driverSubs] = await Promise.all([
      DriverBooking.aggregate(pipeline),
      DriverSubscription.find({ driverId: driverObjectId })
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const totalBookings = result[0]?.metadata[0]?.total || 0;
    const rides = result[0]?.data || [];

    const nowMs = Date.now();
    const activeSub: any =
      driverSubs.find(
        (s: any) =>
          (s.subscriptionStatus === "Active" || s.subscriptionStatus === "Expiring Soon") &&
          new Date(s.expiryDate).getTime() > nowMs
      ) || driverSubs[0];

    let hasSubscription = false;
    let subscription: any = {
      status: "None",
      planName: "No Plan",
      startDate: "-",
      expiryDate: "-",
      daysRemaining: 0,
      localEligible: false,
      outstationEligible: false,
    };

    if (activeSub) {
      const expiryMs = new Date(activeSub.expiryDate).getTime();
      const daysRemaining = Math.max(0, Math.ceil((expiryMs - nowMs) / (1000 * 60 * 60 * 24)));
      let computedStatus = activeSub.subscriptionStatus || "Active";
      if (expiryMs <= nowMs && computedStatus === "Active") {
        computedStatus = "Expired";
      } else if (daysRemaining <= 3 && computedStatus === "Active") {
        computedStatus = "Expiring Soon";
      }

      hasSubscription =
        (computedStatus === "Active" || computedStatus === "Expiring Soon") && expiryMs > nowMs;

      subscription = {
        _id: String(activeSub._id),
        planId: activeSub.planId ? String(activeSub.planId) : "",
        planName: activeSub.planName || "Driver Plan",
        amount: Number(activeSub.amount) || 0,
        durationDays: Number(activeSub.durationDays) || 30,
        billingCycle: activeSub.billingCycle || "monthly",
        status: computedStatus,
        startDate: activeSub.startDate ? new Date(activeSub.startDate).toISOString().split("T")[0] : "-",
        expiryDate: activeSub.expiryDate ? new Date(activeSub.expiryDate).toISOString().split("T")[0] : "-",
        daysRemaining,
        localEligible: Boolean(activeSub.localEligible),
        outstationEligible: Boolean(activeSub.outstationEligible),
        maxRequestsPerDay: Number(activeSub.maxRequestsPerDay) || 999,
        bookingsReceived: Number(activeSub.bookingsReceived) || 0,
        completedBookings: Number(activeSub.completedBookings) || 0,
        paymentStatus: activeSub.paymentStatus || "Successful",
      };
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          rides,
          hasSubscription,
          subscription,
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
    console.error("Error fetching available rides:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

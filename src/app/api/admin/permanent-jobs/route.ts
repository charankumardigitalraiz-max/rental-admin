import { NextRequest, NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import DriverPricing from "@/models/driverPricing";
import PermanentJobBooking from "@/models/permanentJobBooking";
import { verifyAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/permanent-jobs
 * Admin fetches:
 *  - Configured Permanent Job duty tiers (default)
 *  - Or all customer permanent driver bookings when ?view=bookings
 */
export async function GET(req: NextRequest) {
  try {
    const admin = verifyAdmin(req);
    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Admin access required" },
        { status: 401 }
      );
    }

    await connectToDatabase();
    const url = new URL(req.url);
    const view = url.searchParams.get("view");

    // Case 1: Fetch customer bookings
    if (view === "bookings") {
      const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10));
      const limit = Math.max(1, parseInt(url.searchParams.get("limit") || "10", 10));
      const skip = (page - 1) * limit;
      const status = url.searchParams.get("status");

      const query: any = {};
      if (status && status !== "All") {
        query.bookingStatus = status.toLowerCase();
      }

      const total = await PermanentJobBooking.countDocuments(query);
      const bookings = await PermanentJobBooking.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("userId", "firstName lastName phone email custId")
        .populate("assignedDriverId", "firstName lastName phone email driverId")
        .lean();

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
    }

    // Case 2: Fetch configured tiers
    let pricingDoc = await DriverPricing.findOne({}).lean();
    const tiers = (pricingDoc as any)?.permanentJobs || [];

    return NextResponse.json(
      {
        success: true,
        data: tiers,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Admin permanent jobs GET error:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/permanent-jobs
 * Admin saves/updates the entire Permanent Job duty hours and salary tiers list.
 */
export async function POST(req: NextRequest) {
  try {
    const admin = verifyAdmin(req);
    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Admin access required" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const tiers = Array.isArray(body) ? body : body.permanentJobs || body.tiers;

    if (!Array.isArray(tiers)) {
      return NextResponse.json(
        { success: false, message: "Request body must contain a list of tiers" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const updated = await DriverPricing.findOneAndUpdate(
      {},
      { $set: { permanentJobs: tiers } },
      { new: true, upsert: true }
    );

    return NextResponse.json(
      {
        success: true,
        message: "Permanent job tiers saved successfully",
        data: updated?.permanentJobs || [],
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Admin permanent jobs POST error:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}


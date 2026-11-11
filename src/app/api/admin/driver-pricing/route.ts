import { NextRequest, NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import DriverPricing from "@/models/driverPricing";
import { verifyAdmin } from "@/lib/auth";

// GET all driver pricing configurations

export async function GET(request: NextRequest) {
  try {
    const admin = verifyAdmin(request);
    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Admin access required" },
        { status: 401 }
      );
    }

    await connectToDatabase();
    let pricingList = await DriverPricing.find({}).sort({ createdAt: -1 });

    if (!pricingList || pricingList.length === 0) {
      const defaultDoc = await DriverPricing.create({
        local: {
          one_way: {
            morningHours: { hours: 4, timeRange: "06:00-18:00", customerPrice: 400, driverPrice: 320 },
            nightHours: { hours: 4, timeRange: "18:00-06:00", customerPrice: 500, driverPrice: 400 },
            returnVehicles: [
              { id: "ret-bus", name: "Public Bus (RTC / City Bus)", type: "bus", price: 80, description: "Driver returns via local transit or RTC bus service", isActive: true },
              { id: "ret-metro", name: "Metro / Local Train", type: "train", price: 60, description: "Fast suburban transit or metro train token allowance", isActive: true },
              { id: "ret-auto", name: "Auto Rickshaw (3-Wheeler)", type: "auto", price: 150, description: "Quick last-mile auto fare back to city center or hub", isActive: true },
              { id: "ret-cab", name: "Cab / Taxi (Hatchback/Sedan)", type: "cab", price: 350, description: "Comfortable taxi return for driver", isActive: true },
              { id: "ret-bike", name: "Bike Taxi (Rapido / Moto)", type: "bike", price: 120, description: "Single passenger fast bike ride back", isActive: true },
              { id: "ret-owner", name: "Owner Return Drop-Off", type: "owner_drop", price: 0, description: "Vehicle owner personally drops or arranges free return for the driver", isActive: true },
            ],
          },
          round_trip: {
            morningHours: { hours: 8, timeRange: "06:00-18:00", customerPrice: 800, driverPrice: 650 },
            nightHours: { hours: 8, timeRange: "18:00-06:00", customerPrice: 950, driverPrice: 780 },
          },
        },
        outstation: {
          one_way: {
            day: 1,
            customerPrice: 1500,
            driverPrice: 1200,
            morningHours: { hours: 12, timeRange: "06:00-18:00", customerPrice: 1500, driverPrice: 1200 },
            nightHours: { hours: 12, timeRange: "18:00-06:00", customerPrice: 1800, driverPrice: 1450 },
            returnVehicles: [
              { id: "ret-out-bus", name: "Intercity Express Bus (RTC / Private Sleeper)", type: "bus", price: 450, description: "Driver returns via intercity RTC express or private sleeper bus", isActive: true },
              { id: "ret-out-train", name: "Intercity Express / Superfast Train", type: "train", price: 350, description: "Suburban or intercity express train ticket allowance", isActive: true },
              { id: "ret-out-cab", name: "Intercity Taxi / Cab", type: "cab", price: 1500, description: "Direct outstation one-way cab return allowance for driver", isActive: true },
              { id: "ret-out-shared", name: "Shared Intercity Cab / Cruiser", type: "cab", price: 600, description: "Shared taxi or pooled transport return from outstation hub", isActive: true },
              { id: "ret-out-owner", name: "Owner Outstation Return Drop-Off", type: "owner_drop", price: 0, description: "Vehicle owner arranges bus/train ticket or personal return transportation", isActive: true },
            ],
          },
          round_trip: {
            day: 1,
            customerPrice: 2000,
            driverPrice: 1600,
            morningHours: { hours: 12, timeRange: "06:00-18:00", customerPrice: 2000, driverPrice: 1600 },
            nightHours: { hours: 12, timeRange: "18:00-06:00", customerPrice: 2400, driverPrice: 1950 },
          },
        },
        permanentJobs: [],
        valletparking: {
          person: 1,
          hours: 4,
          customerprice: 600,
          driverprice: 480,
        },
      });
      pricingList = [defaultDoc];
    }

    return NextResponse.json({ success: true, data: pricingList }, { status: 200 });
  } catch (error: any) {
    console.error("Error fetching driver pricing:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

// CREATE or UPDATE a driver pricing configuration
export async function POST(request: NextRequest) {
  try {
    const admin = verifyAdmin(request);
    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Admin access required" },
        { status: 401 }
      );
    }

    const body = await request.json();
    await connectToDatabase();

    const { _id, ...updatePayload } = body;
    const filter = _id ? { _id } : {};

    const updatedPricing = await DriverPricing.findOneAndUpdate(
      filter,
      updatePayload,
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );

    return NextResponse.json(
      {
        success: true,
        message: "Driver pricing saved successfully",
        data: updatedPricing,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error saving driver pricing:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

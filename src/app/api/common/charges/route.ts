import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import DriverPricing from "@/models/driverPricing";
import ChargesLimits from "@/models/chargesLimits";
import CancellationPolicy from "@/models/cancellationPolicy";
import PaymentConfig from "@/models/paymentConfig";
import EmailSetting from "@/models/emailSetting";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// GET all driver pricing
export async function GET() {
    try {
        await connectToDatabase();
        let driverPricing = await DriverPricing.find().sort({ createdAt: -1 }).lean();
        
        if (!driverPricing || driverPricing.length === 0) {
            const defaultDoc = await DriverPricing.create({
                local: {
                    one_way: {
                        morningHours: { hours: 4, timeRange: "06:00-18:00", driverPayoutPercentage: 80 },
                        nightHours: { hours: 4, timeRange: "18:00-06:00", driverPayoutPercentage: 80 },
                    },
                    round_trip: {
                        morningHours: { hours: 8, timeRange: "06:00-18:00", driverPayoutPercentage: 80 },
                        nightHours: { hours: 8, timeRange: "18:00-06:00", driverPayoutPercentage: 80 },
                    },
                },
                outstation: {
                    one_way: {
                        day: 1,
                        driverPayoutPercentage: 80,
                        morningHours: { hours: 12, timeRange: "06:00-18:00", driverPayoutPercentage: 80 },
                        nightHours: { hours: 12, timeRange: "18:00-06:00", driverPayoutPercentage: 80 },
                    },
                    round_trip: {
                        day: 1,
                        driverPayoutPercentage: 80,
                        morningHours: { hours: 12, timeRange: "06:00-18:00", driverPayoutPercentage: 80 },
                        nightHours: { hours: 12, timeRange: "18:00-06:00", driverPayoutPercentage: 80 },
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
            driverPricing = [(defaultDoc as any).toObject ? (defaultDoc as any).toObject() : defaultDoc];
        }

        const chargesLimits = await ChargesLimits.findOne().sort({ updatedAt: -1 }).lean();
        const cancellationPolicy = await CancellationPolicy.findOne().sort({ updatedAt: -1 }).lean();
        const rawPaymentConfig: any = await PaymentConfig.findOne()
            .sort({ updatedAt: -1 })
            .select("provider mode keyId testKeyId liveKeyId currency isEnabled cashfreeEnabled cashfreeMode cashfreeAppId cashfreeTestAppId cashfreeLiveAppId")
            .lean();

        const paymentConfig = rawPaymentConfig
            ? {
                  provider: rawPaymentConfig.provider || "razorpay",
                  mode: rawPaymentConfig.mode === "live" ? "live" : "test",
                  keyId:
                      rawPaymentConfig.mode === "live"
                          ? rawPaymentConfig.liveKeyId || rawPaymentConfig.keyId || ""
                          : rawPaymentConfig.testKeyId || rawPaymentConfig.keyId || "",
                  currency: rawPaymentConfig.currency || "INR",
                  isEnabled: rawPaymentConfig.isEnabled !== false,
                  cashfreeEnabled: Boolean(rawPaymentConfig.cashfreeEnabled),
                  cashfreeMode: rawPaymentConfig.cashfreeMode === "live" ? "live" : "test",
                  cashfreeAppId:
                      rawPaymentConfig.cashfreeMode === "live"
                          ? rawPaymentConfig.cashfreeLiveAppId || rawPaymentConfig.cashfreeAppId || ""
                          : rawPaymentConfig.cashfreeTestAppId || rawPaymentConfig.cashfreeAppId || "",
              }
            : null;
        const emailSetting: any = await EmailSetting.findOne()
            .sort({ updatedAt: -1 })
            .select("googleMapKey")
            .lean();

        return NextResponse.json(
            {
                success: true,
                data: driverPricing,
                chargesLimits: chargesLimits || null,
                cancellationPolicy: cancellationPolicy || null,
                paymentConfig: paymentConfig || null,
                googleMapKey: emailSetting?.googleMapKey || "",
            },
            { 
                status: 200,
                headers: {
                    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
                }
            }
        );
    } catch (error: any) {
        return NextResponse.json(
            { success: false, error: error.message },
            { status: 500 }
        );
    }
}

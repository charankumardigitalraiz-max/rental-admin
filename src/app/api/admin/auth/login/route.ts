import { NextRequest, NextResponse } from "next/server";
import Admin from "@/models/admin";
import connectToDatabase from "@/lib/mongodb";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { emitAdminDeviceRevoked } from "@/lib/socket";

function parseUserAgent(ua: string) {
    let browser = "Unknown Browser";
    if (/Edg\//i.test(ua)) browser = "Edge";
    else if (/Chrome\//i.test(ua)) browser = "Chrome";
    else if (/Firefox\//i.test(ua)) browser = "Firefox";
    else if (/Safari\//i.test(ua)) browser = "Safari";

    let os = "Unknown OS";
    if (/Windows/i.test(ua)) os = "Windows";
    else if (/Mac OS|Macintosh/i.test(ua)) os = "macOS";
    else if (/Android/i.test(ua)) os = "Android";
    else if (/iPhone|iPad|iOS/i.test(ua)) os = "iOS";
    else if (/Linux/i.test(ua)) os = "Linux";

    return {
        browser,
        os,
        deviceName: `${browser} on ${os}`,
    };
}

export async function POST(req: NextRequest) {
    try {
        await connectToDatabase();
        const body = await req.json();
        const { email, password, fcmToken } = body;
        const admin = await Admin.findOne({ email, status: true });
        if (!admin)
            return NextResponse.json(
                { success: false, error: "Invalid credentials" },
                { status: 400 }
            );

        if (!admin.password || !bcrypt.compareSync(password, admin.password))
            return NextResponse.json(
                { success: false, error: "Invalid credentials" },
                { status: 400 }
            );

        if (fcmToken) {
            admin.fcmToken = fcmToken;
            try {
                const { subscribeTokensToTopic } = await import("@/lib/firebase-admin");
                await subscribeTokensToTopic([fcmToken], "admin");
                await subscribeTokensToTopic([fcmToken], "all");
            } catch (err: any) {
                console.warn("Could not subscribe admin token on login:", err?.message);
            }
        }

        // Track login device (Hotstar/Amazon-style session tracking)
        const ua = req.headers.get("user-agent") || "";
        const ipAddress =
            req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
            req.headers.get("x-real-ip") ||
            "Unknown IP";
        const { browser, os, deviceName } = parseUserAgent(ua);
        const deviceId = body.deviceId || crypto.randomUUID();

        const devices = Array.isArray(admin.loginDevices) ? admin.loginDevices : [];
        const limit = Math.max(1, Number(admin.loginDeviceLimit) || 1);
        const limitMode = admin.deviceLimitMode || "kick_oldest";

        // Enforce device limit based on admin's configured mode
        const activeDevices = devices.filter((d: any) => d.isActive);
        if (activeDevices.length >= limit) {
            if (limitMode === "block_new") {
                return NextResponse.json(
                    {
                        success: false,
                        error: `Device limit reached (${limit} active device${limit > 1 ? "s" : ""} allowed). Please log out from another device to continue.`,
                        code: "DEVICE_LIMIT_REACHED",
                        loginDeviceLimit: limit,
                        activeDevices: activeDevices.map((d: any) => ({
                            deviceId: d.deviceId,
                            deviceName: d.deviceName,
                            browser: d.browser,
                            os: d.os,
                            ipAddress: d.ipAddress,
                            loggedInAt: d.loggedInAt,
                            lastActiveAt: d.lastActiveAt,
                        })),
                    },
                    { status: 403 }
                );
            } else {
                // kick_oldest (Hotstar/Amazon style): deactivate oldest active devices
                const toDeactivate = activeDevices.length - limit + 1;
                const kickedIds: string[] = [];
                let count = 0;
                for (const d of devices) {
                    if (d.isActive && count < toDeactivate) {
                        d.isActive = false;
                        kickedIds.push(d.deviceId);
                        count++;
                    }
                }
                if (kickedIds.length > 0) {
                    emitAdminDeviceRevoked(
                        String(admin._id),
                        kickedIds,
                        "You have been logged out because your account was signed in on another device."
                    );
                }
            }
        }

        devices.push({
            deviceId,
            deviceName,
            browser,
            os,
            ipAddress,
            userAgent: ua,
            loggedInAt: new Date(),
            lastActiveAt: new Date(),
            isActive: true,
        });

        await Admin.findByIdAndUpdate(
            admin._id,
            {
                $set: {
                    ...(fcmToken ? { fcmToken } : {}),
                    loginDevices: devices,
                    lastLogin: new Date(),
                },
            },
            { new: true }
        );

        const token = jwt.sign(
            { id: admin._id, role: admin.role, deviceId },
            process.env.JWT_SECRET || "fallback_secret",
            { expiresIn: "30d" }
        );

        const response = NextResponse.json({ success: true, token, data: admin }, { status: 200 });

        response.cookies.set("admin_token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            path: "/",
            maxAge: 60 * 60 * 24 * 30 // 30 days in seconds
        });

        return response;
    } catch (error: any) {
        return NextResponse.json(
            { success: false, error: error.message },
            { status: 400 }
        );
    }
}
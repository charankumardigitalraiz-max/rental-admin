import { NextRequest, NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import ApiLog from "@/models/apiLog";
import { verifyAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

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

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const limit = Math.min(200, Math.max(10, Number(searchParams.get("limit")) || 50));
    const method = (searchParams.get("method") || "").trim().toUpperCase();
    const statusGroup = (searchParams.get("statusGroup") || "").trim();
    const actorType = (searchParams.get("actorType") || "").trim().toLowerCase();
    const search = (searchParams.get("search") || "").trim();

    const query: any = {};
    if (method && method !== "ALL") query.method = method;
    if (actorType && actorType !== "all") query.actorType = actorType;
    if (statusGroup === "2xx") query.statusCode = { $gte: 200, $lt: 300 };
    else if (statusGroup === "4xx") query.statusCode = { $gte: 400, $lt: 500 };
    else if (statusGroup === "5xx") query.statusCode = { $gte: 500 };

    if (search) {
      query.$or = [
        { path: { $regex: search, $options: "i" } },
        { ip: { $regex: search, $options: "i" } },
        { errorMessage: { $regex: search, $options: "i" } },
      ];
    }

    const [logs, total] = await Promise.all([
      ApiLog.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      ApiLog.countDocuments(query),
    ]);

    return NextResponse.json({
      success: true,
      data: logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || "Failed to fetch API logs" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const admin = verifyAdmin(request);
    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Admin access required" },
        { status: 401 }
      );
    }

    await connectToDatabase();
    await ApiLog.deleteMany({});

    return NextResponse.json({
      success: true,
      message: "All API logs cleared",
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || "Failed to clear API logs" },
      { status: 500 }
    );
  }
}

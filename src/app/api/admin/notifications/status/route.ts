import { NextRequest, NextResponse } from "next/server";
import { getFirebaseStatus } from "@/lib/firebase-admin";
import { verifyAdmin } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const admin = verifyAdmin(req);
    const status = getFirebaseStatus();

    if (!admin) {
      return NextResponse.json({
        success: true,
        firebase: {
          configured: status.configured,
          error: status.configured ? undefined : status.error,
        },
      });
    }

    return NextResponse.json({
      success: true,
      firebase: status,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

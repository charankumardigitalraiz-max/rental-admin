import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const MIME_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf",
};

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const segments = (await params).path || [];
    if (segments.length === 0) {
      return NextResponse.json({ success: false, message: "File path required" }, { status: 400 });
    }

    const uploadsRoot = path.resolve(process.cwd(), "public", "uploads");
    const targetPath = path.resolve(uploadsRoot, ...segments);

    // Prevent directory traversal outside public/uploads
    if (!targetPath.startsWith(uploadsRoot + path.sep) && targetPath !== uploadsRoot) {
      return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
    }

    if (!fs.existsSync(targetPath) || !fs.statSync(targetPath).isFile()) {
      return NextResponse.json({ success: false, message: "File not found" }, { status: 404 });
    }

    const ext = path.extname(targetPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    const fileBuffer = fs.readFileSync(targetPath);

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || "Failed to read file" },
      { status: 500 }
    );
  }
}

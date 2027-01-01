import connectToDatabase from "@/lib/mongodb";
import ApiLog from "@/models/apiLog";
import { emitNewApiLog } from "@/lib/socket";

export interface LogApiRequestParams {
  method: string;
  path: string;
  statusCode: number;
  durationMs?: number;
  ip?: string;
  userAgent?: string;
  actorType?: "admin" | "driver" | "user" | "guest";
  actorId?: string;
  errorMessage?: string;
}

export async function logApiRequest(params: LogApiRequestParams): Promise<void> {
  try {
    await connectToDatabase();
    const doc = await ApiLog.create({
      method: params.method.toUpperCase(),
      path: params.path,
      statusCode: params.statusCode,
      durationMs: params.durationMs ?? 0,
      ip: params.ip ?? "",
      userAgent: params.userAgent ?? "",
      actorType: params.actorType ?? "guest",
      actorId: params.actorId ?? "",
      errorMessage: params.errorMessage ?? "",
    });

    emitNewApiLog({
      _id: String(doc._id),
      method: doc.method,
      path: doc.path,
      statusCode: doc.statusCode,
      durationMs: doc.durationMs,
      ip: doc.ip,
      userAgent: doc.userAgent,
      actorType: doc.actorType,
      actorId: doc.actorId,
      errorMessage: doc.errorMessage,
      createdAt: doc.createdAt,
    });
  } catch (err) {
    // Non-blocking: never break API responses if logging fails
  }
}

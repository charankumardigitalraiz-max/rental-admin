import { NextRequest, NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import SupportQuery from "@/models/supportQuery";
import { verifyAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const admin = verifyAdmin(req);
    if (!admin) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || "all";
    const search = (searchParams.get("search") || "").trim();

    const query: Record<string, any> = {};
    if (status !== "all" && status !== "All") {
      query.status = status;
    }
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query.$or = [
        { ticketId: { $regex: escaped, $options: "i" } },
        { name: { $regex: escaped, $options: "i" } },
        { email: { $regex: escaped, $options: "i" } },
        { subject: { $regex: escaped, $options: "i" } },
        { category: { $regex: escaped, $options: "i" } },
        { bookingId: { $regex: escaped, $options: "i" } },
      ];
    }

    const [tickets, allTickets] = await Promise.all([
      SupportQuery.find(query).sort({ createdAt: -1 }).limit(100).lean(),
      SupportQuery.find({}).select("status priority category createdAt updatedAt").lean(),
    ]);

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    let openCount = 0;
    let inReviewCount = 0;
    let resolvedCount = 0;
    let closedCount = 0;
    let resolvedToday = 0;
    const categoryMap = new Map<string, number>();

    const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const last7Days: { key: string; day: string; opened: number; resolved: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      last7Days.push({ key, day: dayLabels[d.getDay()], opened: 0, resolved: 0 });
    }
    const dayIndex = new Map(last7Days.map((item, idx) => [item.key, idx]));

    for (const t of allTickets as any[]) {
      const st = String(t.status || "Open");
      if (st === "Open") openCount++;
      else if (st === "In Review") inReviewCount++;
      else if (st === "Resolved") resolvedCount++;
      else if (st === "Closed") closedCount++;

      const cat = String(t.category || "General Support").trim();
      categoryMap.set(cat, (categoryMap.get(cat) || 0) + 1);

      if (t.createdAt) {
        const createdKey = new Date(t.createdAt).toISOString().slice(0, 10);
        const idx = dayIndex.get(createdKey);
        if (idx !== undefined) last7Days[idx].opened++;
      }

      if (st === "Resolved" || st === "Closed") {
        const resolvedDate = t.updatedAt ? new Date(t.updatedAt) : null;
        if (resolvedDate) {
          if (resolvedDate >= todayStart) resolvedToday++;
          const resKey = resolvedDate.toISOString().slice(0, 10);
          const idx = dayIndex.get(resKey);
          if (idx !== undefined) last7Days[idx].resolved++;
        }
      }
    }

    const totalCount = allTickets.length;
    const resolutionRate =
      totalCount > 0 ? Math.round(((resolvedCount + closedCount) / totalCount) * 100) : 0;

    const byCategory = Array.from(categoryMap.entries())
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    return NextResponse.json({
      success: true,
      data: tickets.map((t: any) => ({
        id: String(t._id),
        ticketId: t.ticketId,
        name: t.name,
        email: t.email,
        phone: t.phone,
        category: t.category || "General Support",
        subject: t.subject,
        message: t.message,
        bookingId: t.bookingId || "",
        priority: t.priority || "Normal",
        status: t.status || "Open",
        messages: Array.isArray(t.messages)
          ? t.messages.map((m: any) => ({
              id: String(m._id || Math.random()),
              sender: m.sender || "admin",
              senderName: m.senderName || (m.sender === "customer" ? t.name : "Support Team"),
              text: m.text || "",
              createdAt: m.createdAt || t.createdAt,
            }))
          : [],
        createdAt: t.createdAt,
        updatedAt: t.updatedAt,
      })),
      stats: {
        total: totalCount,
        open: openCount,
        inReview: inReviewCount,
        resolved: resolvedCount,
        closed: closedCount,
        resolvedToday,
        resolutionRate,
      },
      charts: {
        overTime: last7Days.map(({ day, opened, resolved }) => ({ day, opened, resolved })),
        byCategory,
      },
    });
  } catch (error: any) {
    console.error("GET /api/admin/support-tickets error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to fetch support tickets" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = verifyAdmin(req);
    if (!admin) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const body = await req.json().catch(() => ({}));
    const { id, status, priority } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: "Ticket id is required" }, { status: 400 });
    }

    const update: Record<string, any> = {};
    if (status && ["Open", "In Review", "Resolved", "Closed"].includes(status)) {
      update.status = status;
    }
    if (priority && ["Normal", "High", "Urgent"].includes(priority)) {
      update.priority = priority;
    }

    if (Object.keys(update).length === 0) {
      return NextResponse.json(
        { success: false, error: "No valid fields to update" },
        { status: 400 }
      );
    }

    const updated = await SupportQuery.findByIdAndUpdate(id, update, { new: true }).lean();
    if (!updated) {
      return NextResponse.json({ success: false, error: "Ticket not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: "Ticket updated successfully",
      data: {
        id: String((updated as any)._id),
        status: (updated as any).status,
        priority: (updated as any).priority,
      },
    });
  } catch (error: any) {
    console.error("PATCH /api/admin/support-tickets error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to update ticket" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = verifyAdmin(req);
    if (!admin) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const body = await req.json().catch(() => ({}));
    const { id, text } = body;

    if (!id || !text || !String(text).trim()) {
      return NextResponse.json(
        { success: false, error: "Ticket id and message text are required" },
        { status: 400 }
      );
    }

    const ticket = await SupportQuery.findById(id);
    if (!ticket) {
      return NextResponse.json({ success: false, error: "Ticket not found" }, { status: 404 });
    }

    const newMessage = {
      sender: "admin" as const,
      senderName: (admin as any)?.name || (admin as any)?.email || "Support Admin",
      text: String(text).trim(),
      createdAt: new Date(),
    };

    if (!Array.isArray(ticket.messages)) {
      ticket.messages = [];
    }
    ticket.messages.push(newMessage);
    if (ticket.status === "Open") {
      ticket.status = "In Review";
    }
    await ticket.save();

    const savedMsg = ticket.messages[ticket.messages.length - 1] as any;
    return NextResponse.json({
      success: true,
      message: "Reply sent",
      data: {
        ticketId: String(ticket._id),
        status: ticket.status,
        reply: {
          id: String(savedMsg?._id || Date.now()),
          sender: savedMsg?.sender || "admin",
          senderName: savedMsg?.senderName || newMessage.senderName,
          text: savedMsg?.text || newMessage.text,
          createdAt: savedMsg?.createdAt || newMessage.createdAt,
        },
      },
    });
  } catch (error: any) {
    console.error("POST /api/admin/support-tickets error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to send reply" },
      { status: 500 }
    );
  }
}

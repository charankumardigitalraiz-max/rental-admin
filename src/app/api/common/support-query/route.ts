import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import SupportQuery from "@/models/supportQuery";
import Admin from "@/models/admin";
import EmailSetting from "@/models/emailSetting";
import { sendEmail } from "@/lib/mailer";
import { renderDrivonixEmailTemplate } from "@/lib/emailTemplate";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { name, email, phone, category, subject, message, bookingId, priority } = body;

        if (!name || !email || !phone || !subject || !message) {
            return NextResponse.json(
                { success: false, error: "Please fill in all required fields (Name, Email, Phone, Subject, and Message)." },
                { status: 400 }
            );
        }

        await connectToDatabase();

        const ticketId = `DR-Q-${Math.floor(100000 + Math.random() * 900000)}`;

        const newQuery = await SupportQuery.create({
            ticketId,
            name: name.trim(),
            email: email.trim().toLowerCase(),
            phone: phone.trim(),
            category: category || "General Support",
            subject: subject.trim(),
            message: message.trim(),
            bookingId: bookingId ? bookingId.trim() : "",
            priority: priority || "Normal",
            status: "Open",
        });

        // Send notification email to Admin(s) & confirmation email to Customer
        (async () => {
            const [admins, emailSetting] = await Promise.all([
                Admin.find({ status: { $ne: false }, email: { $exists: true, $ne: "" } }).select("email").lean(),
                EmailSetting.findOne().sort({ updatedAt: -1 }).select("fromEmail").lean(),
            ]);

            const adminEmails = new Set<string>();
            for (const a of admins) {
                if ((a as any).email) adminEmails.add(String((a as any).email).trim().toLowerCase());
            }
            if (emailSetting?.fromEmail) adminEmails.add(String(emailSetting.fromEmail).trim().toLowerCase());
            adminEmails.add("drivonix2@gmail.com");

            const details = [
                { label: "Ticket ID", value: newQuery.ticketId },
                { label: "Status", value: newQuery.status },
                { label: "Customer Name", value: newQuery.name },
                { label: "Phone Number", value: newQuery.phone },
                { label: "Email Address", value: newQuery.email },
                ...(newQuery.bookingId ? [{ label: "Booking ID", value: newQuery.bookingId }] : []),
                { label: "Subject", value: newQuery.subject, fullWidth: true },
                { label: "Message", value: newQuery.message, fullWidth: true },
            ];

            const adminHtml = renderDrivonixEmailTemplate({
                preheader: `New Support Query ${newQuery.ticketId} from ${newQuery.name}`,
                eyebrow: "Support Desk Alert",
                title: `New Support Query: ${newQuery.ticketId}`,
                greeting: "Hello Admin,",
                message: `A new support query has been submitted via the DRIVONIX Contact & Support page by ${newQuery.name}.`,
                details,
                ctaLabel: `Call ${newQuery.name}`,
                ctaUrl: `tel:${newQuery.phone}`,
                note: `Reply directly to ${newQuery.email} or call ${newQuery.phone} to assist the customer.`,
            });

            await Promise.all(
                Array.from(adminEmails).map((to) =>
                    sendEmail({
                        to,
                        subject: `[Support ${newQuery.ticketId}] ${newQuery.subject} — ${newQuery.name}`,
                        html: adminHtml,
                    }).catch((err) => console.warn("[SupportQuery] Admin email warning:", err?.message))
                )
            );

            // Customer acknowledgement email
            const customerHtml = renderDrivonixEmailTemplate({
                preheader: `Support Ticket ${newQuery.ticketId} Received`,
                eyebrow: "Support Acknowledgement",
                title: "We Received Your Support Query",
                greeting: `Hello ${newQuery.name},`,
                message: "Thank you for contacting DRIVONIX. Your support query has been logged and our Hyderabad dispatch team will get back to you shortly.",
                details: [
                    { label: "Ticket ID", value: newQuery.ticketId },
                    { label: "Status", value: newQuery.status },
                    { label: "Subject", value: newQuery.subject, fullWidth: true },
                    ...(newQuery.bookingId ? [{ label: "Booking ID", value: newQuery.bookingId }] : []),
                ],
                ctaLabel: "Call 24/7 Helpline",
                ctaUrl: "tel:+917799667934",
            });

            sendEmail({
                to: newQuery.email,
                subject: `DRIVONIX Support Ticket #${newQuery.ticketId} Received`,
                html: customerHtml,
            }).catch((err) => console.warn("[SupportQuery] Customer email warning:", err?.message));
        })().catch((err) => console.warn("[SupportQuery] Email dispatch warning:", err?.message));

        return NextResponse.json(
            {
                success: true,
                message: "Your support query has been logged successfully. Our executive will reach out to you within 30 minutes.",
                data: {
                    ticketId: newQuery.ticketId,
                    name: newQuery.name,
                    category: newQuery.category,
                    status: newQuery.status,
                    createdAt: newQuery.createdAt,
                },
            },
            { status: 201 }
        );
    } catch (error: any) {
        console.error("Error creating support query:", error);
        return NextResponse.json(
            { success: false, error: error.message || "Failed to submit query. Please try again or call our 24/7 helpline." },
            { status: 500 }
        );
    }
}

export async function GET(req: Request) {
    try {
        const url = new URL(req.url);
        const ticketId = url.searchParams.get("ticketId");

        if (!ticketId) {
            return NextResponse.json(
                { success: false, error: "ticketId query parameter is required" },
                { status: 400 }
            );
        }

        await connectToDatabase();
        const query = await SupportQuery.findOne({ ticketId: ticketId.trim().toUpperCase() }).lean();

        if (!query) {
            return NextResponse.json(
                { success: false, error: "Support ticket not found. Please verify your reference number." },
                { status: 404 }
            );
        }

        return NextResponse.json(
            {
                success: true,
                data: {
                    ticketId: (query as any).ticketId,
                    name: (query as any).name,
                    category: (query as any).category,
                    subject: (query as any).subject,
                    status: (query as any).status,
                    createdAt: (query as any).createdAt,
                },
            },
            { status: 200 }
        );
    } catch (error: any) {
        console.error("Error fetching support query:", error);
        return NextResponse.json(
            { success: false, error: error.message || "Failed to fetch ticket status" },
            { status: 500 }
        );
    }
}

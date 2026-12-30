import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import UserJob from "@/models/userJob";
import Transaction from "@/models/transaction";
import Customer from "@/models/customer";
import Admin from "@/models/admin";
import EmailSetting from "@/models/emailSetting";
import { verifyUser } from "@/lib/auth";
import { emitNewAvailableJob } from "@/lib/socket";
import { dispatchNotification } from "@/lib/notifications";
import { sendEmail } from "@/lib/mailer";
import { renderJobPostingEmailTemplate } from "@/lib/emailTemplate";
import crypto from "crypto";

/**
 * POST /api/user/jobs
 * Creates a user job posting with title, monthlySalary, joiningDate, description,
 * Razorpay payment integration, and automated 1-month validity.
 */
export async function POST(request: Request) {
  try {
    const userPayload: any = verifyUser(request);
    if (!userPayload?.id) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Invalid or missing token" },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const {
      title,
      monthlySalary,
      salary, // fallback alias
      hours,
      totalHours, // fallback alias
      joiningDate,
      description,
      paymentAmount = 0,
      paymentMethod = "razorpay",
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      location = "",
      jobType = "full_time",
      contactPhone = "",
    } = body;

    // Validate required fields
    if (!title || (!monthlySalary && !salary) || !joiningDate || !description) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Missing required fields: title, monthlySalary, joiningDate, and description are required.",
        },
        { status: 400 }
      );
    }

    const effectiveSalary = Number(monthlySalary || salary);
    if (isNaN(effectiveSalary) || effectiveSalary < 0) {
      return NextResponse.json(
        { success: false, message: "monthlySalary must be a valid non-negative number." },
        { status: 400 }
      );
    }

    const effectiveHours = hours !== undefined ? Number(hours) : (totalHours !== undefined ? Number(totalHours) : 0);

    const parsedJoiningDate = new Date(joiningDate);
    if (isNaN(parsedJoiningDate.getTime())) {
      return NextResponse.json(
        { success: false, message: "Invalid joiningDate format. Provide a valid date string." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const userId = new mongoose.Types.ObjectId(userPayload.id);
    const customer = await Customer.findById(userId).lean();

    // 1-month validity calculation
    const validFrom = new Date();
    const validUntil = new Date(validFrom);
    validUntil.setMonth(validUntil.getMonth() + 1);

    // Optional verification of Razorpay payment signature if RAZORPAY_KEY_SECRET is configured
    let verifiedPaymentStatus: "pending" | "paid" | "failed" = "pending";
    if (razorpayPaymentId) {
      const razorpaySecret = process.env.RAZORPAY_KEY_SECRET;
      if (razorpaySecret && razorpayOrderId && razorpaySignature) {
        const generatedSignature = crypto
          .createHmac("sha256", razorpaySecret)
          .update(`${razorpayOrderId}|${razorpayPaymentId}`)
          .digest("hex");

        if (generatedSignature === razorpaySignature) {
          verifiedPaymentStatus = "paid";
        } else {
          verifiedPaymentStatus = "failed";
        }
      } else {
        // When payment ID is provided (client-side successful checkout)
        verifiedPaymentStatus = "paid";
      }
    }

    // Create the job record
    const newJob = await UserJob.create({
      userId,
      title: title.trim(),
      monthlySalary: effectiveSalary,
      hours: isNaN(effectiveHours) ? 0 : effectiveHours,
      joiningDate: parsedJoiningDate,
      description: description.trim(),
      paymentAmount: Number(paymentAmount) || 0,
      paymentMethod,
      paymentStatus: verifiedPaymentStatus,
      razorpayOrderId: razorpayOrderId || null,
      razorpayPaymentId: razorpayPaymentId || null,
      razorpaySignature: razorpaySignature || null,
      validFrom,
      validUntil,
      status: "active",
      location: location || "",
      jobType: jobType || "full_time",
      contactPhone: contactPhone || customer?.phone || "",
    });

    // Log transaction in transactions collection (matching Transaction status enum: Success | Pending | Failed)
    try {
      const txnStatus =
        verifiedPaymentStatus === "paid"
          ? "Success"
          : verifiedPaymentStatus === "failed"
            ? "Failed"
            : "Pending";
      await Transaction.create({
        bookingId: newJob._id,
        customerId: userId,
        serviceType: "Job Posting",
        customerOrDriverName: customer
          ? `${customer.firstName || ""} ${customer.lastName || ""}`.trim() || customer.phone
          : "Customer",
        planName: `${newJob.jobId}: ${title.trim()}`,
        amount: Number(paymentAmount) || 0,
        method: paymentMethod || "Razorpay",
        payoutAmount: 0,
        platformCommission: verifiedPaymentStatus === "paid" ? Number(paymentAmount) || 0 : 0,
        status: txnStatus,
      });
    } catch (txnErr: any) {
      console.warn("User job transaction log notice:", txnErr?.message);
    }

    const isCashOrPaid =
      String(newJob.paymentMethod || "").toLowerCase() === "cash" ||
      newJob.paymentStatus === "paid";

    if (isCashOrPaid) {
      // Broadcast new available job to all drivers via socket
      emitNewAvailableJob({
      _id: newJob._id,
      jobId: newJob.jobId,
      title: newJob.title,
      monthlySalary: newJob.monthlySalary,
      hours: newJob.hours,
      joiningDate: newJob.joiningDate,
      description: newJob.description,
      location: newJob.location,
      jobType: newJob.jobType,
      contactPhone: newJob.contactPhone,
      validUntil: newJob.validUntil,
      createdAt: newJob.createdAt,
      userDetails: customer
        ? {
            firstName: customer.firstName,
            lastName: customer.lastName,
            phone: customer.phone,
          }
        : null,
    });

    // Trigger Firebase push notification to Drivers and Admin
    dispatchNotification({
      title: `New Driver Job Available: ${newJob.title}`,
      message: `Monthly Salary: ₹${newJob.monthlySalary}${newJob.hours ? ` (${newJob.hours} hrs/day)` : ""}. Tap to view job details.`,
      targetAudience: "Drivers",
      type: "Booking",
      data: {
        jobId: String(newJob.jobId),
        jobMongoId: String(newJob._id),
        title: String(newJob.title),
        monthlySalary: String(newJob.monthlySalary),
        hours: String(newJob.hours || 0),
        location: String(newJob.location || ""),
      },
      sentBy: "User Job Portal",
    }).catch((pushErr) => console.warn("[UserJob] Push notification warning (Drivers):", pushErr?.message));

    dispatchNotification({
      title: `New Job Posting #${newJob.jobId}`,
      message: `${newJob.title} (₹${newJob.monthlySalary}/mo) posted by ${customer?.firstName || "Customer"}.`,
      targetAudience: "Admin",
      type: "Booking",
      data: {
        jobId: String(newJob.jobId),
        jobMongoId: String(newJob._id),
      },
      sentBy: "User Job Portal",
    }).catch((pushErr) => console.warn("[UserJob] Push notification warning (Admin):", pushErr?.message));
    }

    // Send confirmation & alert emails to both Customer and Admin
    const customerFullName = [customer?.firstName, customer?.lastName].filter(Boolean).join(" ") || "Customer";
    const joiningFormatted = parsedJoiningDate.toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    const validUntilFormatted = validUntil.toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    const commonEmailPayload = {
      customerName: customerFullName,
      customerPhone: customer?.phone || newJob.contactPhone || undefined,
      customerEmail: customer?.email || undefined,
      jobId: String(newJob.jobId),
      title: newJob.title,
      monthlySalary: Number(newJob.monthlySalary || 0),
      hours: Number(newJob.hours || 0),
      joiningDate: joiningFormatted,
      validUntil: validUntilFormatted,
      location: newJob.location || undefined,
      jobType: newJob.jobType || undefined,
      paymentAmount: Number(newJob.paymentAmount || 0),
      paymentStatus: newJob.paymentStatus,
    };

    const customerEmail = customer?.email || body.email;
    if (customerEmail) {
      const custHtml = renderJobPostingEmailTemplate({
        ...commonEmailPayload,
        recipientRole: "customer",
      });
      sendEmail({
        to: String(customerEmail),
        subject: `DRIVONIX Job Posting #${newJob.jobId} Is Live`,
        html: custHtml,
      }).catch((err) => console.warn("[UserJob] Customer email warning:", err?.message));
    }

    (async () => {
      const [admins, emailSetting] = await Promise.all([
        Admin.find({ status: { $ne: false }, email: { $exists: true, $ne: "" } }).select("email").lean(),
        EmailSetting.findOne().sort({ updatedAt: -1 }).select("fromEmail smtpUser").lean(),
      ]);
      const adminEmails = new Set<string>();
      for (const a of admins) {
        if ((a as any).email) adminEmails.add(String((a as any).email).trim().toLowerCase());
      }
      if (emailSetting?.fromEmail) adminEmails.add(String(emailSetting.fromEmail).trim().toLowerCase());
      adminEmails.add("drivonix2@gmail.com");

      const adminHtml = renderJobPostingEmailTemplate({
        ...commonEmailPayload,
        recipientRole: "admin",
      });
      await Promise.all(
        Array.from(adminEmails).map((to) =>
          sendEmail({
            to,
            subject: `New Job Posting #${newJob.jobId} — ${newJob.title}`,
            html: adminHtml,
          }).catch((err) => console.warn("[UserJob] Admin email warning:", err?.message)),
        ),
      );
    })().catch((err) => console.warn("[UserJob] Admin email lookup warning:", err?.message));

    return NextResponse.json(
      {
        success: true,
        message: "Job created successfully with 1 month validity.",
        job: newJob,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Error creating user job:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/user/jobs
 * Returns jobs posted by the logged-in user or available active listings with pagination and filtering.
 */
export async function GET(request: Request) {
  try {
    const userPayload: any = verifyUser(request);
    if (!userPayload?.id) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Invalid or missing token" },
        { status: 401 }
      );
    }

    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.max(1, parseInt(searchParams.get("limit") || "10", 10));
    const skip = (page - 1) * limit;

    const filterByUser = searchParams.get("myJobs") === "true" || searchParams.get("userOnly") === "true";
    const status = searchParams.get("status");
    const search = searchParams.get("search");

    const query: any = {};

    if (filterByUser) {
      query.userId = new mongoose.Types.ObjectId(userPayload.id);
    }

    if (status) {
      query.status = status;
    }

    if (search && search.trim()) {
      const searchRegex = { $regex: search.trim(), $options: "i" };
      query.$or = [
        { title: searchRegex },
        { description: searchRegex },
        { location: searchRegex },
        { jobId: searchRegex },
      ];
    }

    // Auto-expire listings that have passed validUntil
    const now = new Date();
    await UserJob.updateMany(
      { validUntil: { $lt: now }, status: "active" },
      { status: "expired" }
    );

    const total = await UserJob.countDocuments(query);
    const jobs = await UserJob.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    return NextResponse.json(
      {
        success: true,
        data: {
          jobs,
          pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit) || 1,
          },
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error fetching user jobs:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

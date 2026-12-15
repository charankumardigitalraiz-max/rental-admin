export interface EmailDetailRow {
  label: string;
  value: string;
  fullWidth?: boolean;
}

export interface DrivonixEmailOptions {
  preheader?: string;
  eyebrow?: string;
  title?: string;
  greeting?: string;
  message?: string;
  details?: EmailDetailRow[];
  ctaLabel?: string;
  ctaUrl?: string;
  note?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderDrivonixEmailTemplate(options: DrivonixEmailOptions = {}): string {
  const {
    preheader = 'DRIVONIX — Acting Drivers & Event Valet',
    eyebrow = 'Confirmation',
    title = 'Your Booking Is Confirmed',
    greeting = 'Hello,',
    message = 'Thank you for choosing DRIVONIX. Your request has been confirmed.',
    details = [
      { label: 'Service', value: 'Hourly City Acting Driver' },
      { label: 'Status', value: 'Confirmed' },
      { label: 'Support', value: '+91 77996 67934' },
    ],
    ctaLabel = 'Call Support',
    ctaUrl = 'tel:+917799667934',
    note = 'Need to update your pickup time or venue? Call +91 77996 67934 or reply to drivonix2@gmail.com.',
  } = options;

  const detailItemsHtml = details
    .map((row) => {
      const isFull = row.fullWidth || row.value.length > 36;
      return `
        <div class="${isFull ? 'detail-item detail-full' : 'detail-item'}" style="display:inline-block;vertical-align:top;width:${isFull ? '100%' : '48%'};box-sizing:border-box;padding:10px 12px 10px 0;">
          <div style="font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;color:#64748b;margin-bottom:4px;">
            ${escapeHtml(row.label)}
          </div>
          <div style="font-size:14px;font-weight:600;color:#0f172a;line-height:1.45;">
            ${escapeHtml(row.value)}
          </div>
        </div>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)} | DRIVONIX</title>
    <style>
      @media only screen and (max-width: 600px) {
        .email-outer { padding: 16px 10px !important; }
        .email-card { padding: 24px 20px !important; }
        .detail-item { display: block !important; width: 100% !important; padding-right: 0 !important; }
      }
    </style>
  </head>
  <body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;color:#0f172a;-webkit-font-smoothing:antialiased;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="email-outer" style="background-color:#f8fafc;padding:36px 20px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:640px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:14px;">
            <tr>
              <td class="email-card" style="padding:36px 40px;background-color:#ffffff;border-radius:14px;">
                <!-- Clean White Header -->
                <div style="padding-bottom:20px;border-bottom:1px solid #e2e8f0;margin-bottom:24px;">
                  <div style="font-size:12px;font-weight:700;letter-spacing:0.22em;text-transform:uppercase;color:#023526;">
                    DRIVONIX
                  </div>
                  <div style="font-size:12px;font-weight:600;color:#8c6d43;margin-top:12px;">
                    ${escapeHtml(eyebrow)}
                  </div>
                  <h1 style="margin:4px 0 0;font-size:24px;line-height:1.25;font-weight:700;color:#0f172a;">
                    ${escapeHtml(title)}
                  </h1>
                </div>

                <!-- Greeting & Message -->
                <p style="margin:0 0 8px;font-size:15px;font-weight:600;color:#0f172a;">
                  ${escapeHtml(greeting)}
                </p>
                <p style="margin:0 0 24px;font-size:14.5px;line-height:1.65;color:#334155;">
                  ${escapeHtml(message)}
                </p>

                <!-- Clean 2-Column Responsive Details (No Table) -->
                ${
                  details.length > 0
                    ? `<div style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:14px 20px;margin-bottom:26px;font-size:0;">
                        ${detailItemsHtml}
                      </div>`
                    : ''
                }

                <!-- Action Button -->
                ${
                  ctaLabel && ctaUrl
                    ? `<div style="margin:0 0 24px;">
                        <a href="${escapeHtml(ctaUrl)}" style="display:inline-block;padding:12px 24px;border-radius:8px;background-color:#023526;color:#ffffff;font-size:13.5px;font-weight:600;text-decoration:none;">
                          ${escapeHtml(ctaLabel)}
                        </a>
                      </div>`
                    : ''
                }

                <!-- Note -->
                <p style="margin:0 0 28px;font-size:13px;line-height:1.6;color:#475569;">
                  ${escapeHtml(note)}
                </p>

                <!-- Minimal White Footer -->
                <div style="padding-top:20px;border-top:1px solid #e2e8f0;font-size:12px;line-height:1.6;color:#64748b;">
                  <div style="font-weight:700;color:#0f172a;">DRIVONIX Driver &amp; Valet Services</div>
                  <div>11-3-357/16/4/A, Parsigutta, Secunderabad, Hyderabad, Telangana, India</div>
                  <div style="margin-top:4px;">
                    <a href="tel:+917799667934" style="color:#023526;text-decoration:none;font-weight:600;">+91 77996 67934</a>
                    &nbsp;&middot;&nbsp;
                    <a href="mailto:drivonix2@gmail.com" style="color:#023526;text-decoration:none;font-weight:600;">drivonix2@gmail.com</a>
                  </div>
                </div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export interface WelcomeEmailData {
  customerName?: string;
  email?: string;
  city?: string;
}

export function renderWelcomeEmailTemplate(data: WelcomeEmailData = {}): string {
  const name = data.customerName?.trim() || 'Valued Guest';
  const city = data.city?.trim() || 'Hyderabad';

  return renderDrivonixEmailTemplate({
    preheader: `Welcome to DRIVONIX, ${name}.`,
    eyebrow: 'Welcome',
    title: 'Welcome to DRIVONIX',
    greeting: `Hi ${name},`,
    message: `Thank you for joining DRIVONIX in ${city}. You now have 24/7 access to police-verified acting drivers for city or highway trips and uniformed valet teams for events.`,
    details: [
      { label: 'Account Status', value: 'Active' },
      { label: 'Services', value: 'City Driver · Outstation · Event Valet', fullWidth: true },
      ...(data.email ? [{ label: 'Registered Email', value: data.email }] : []),
    ],
    ctaLabel: 'Call 24/7 Concierge',
    ctaUrl: 'tel:+917799667934',
    note: 'Save +91 77996 67934 for instant dispatch support anytime.',
  });
}

export interface DriverBookingEmailData {
  customerName?: string;
  bookingId: string;
  serviceType: string;
  tripType: string;
  scheduledStartTime: string;
  durationLabel?: string;
  pickupAddress: string;
  dropAddress?: string;
  vehicleInfo?: string;
  startOtp?: string;
  totalAmount?: number;
}

export function renderDriverBookingConfirmationEmailTemplate(
  data: DriverBookingEmailData,
): string {
  const name = data.customerName?.trim() || 'Valued Customer';
  const serviceLabel =
    data.serviceType.toLowerCase() === 'outstation'
      ? 'Outstation Chauffeur'
      : 'City Acting Driver';
  const tripLabel = data.tripType === 'round_trip' ? 'Round Trip' : 'One-Way';

  const details: EmailDetailRow[] = [
    { label: 'Booking ID', value: data.bookingId },
    { label: 'Service', value: `${serviceLabel} · ${tripLabel}` },
    { label: 'Pickup Time', value: data.scheduledStartTime },
    ...(data.durationLabel ? [{ label: 'Duration', value: data.durationLabel }] : []),
    ...(data.vehicleInfo ? [{ label: 'Vehicle', value: data.vehicleInfo }] : []),
    ...(data.startOtp ? [{ label: 'Start OTP', value: data.startOtp }] : []),
    ...(typeof data.totalAmount === 'number'
      ? [{ label: 'Total Amount', value: `₹${data.totalAmount.toLocaleString('en-IN')}` }]
      : []),
    { label: 'Pickup Address', value: data.pickupAddress, fullWidth: true },
    ...(data.dropAddress
      ? [{ label: 'Drop Address', value: data.dropAddress, fullWidth: true }]
      : []),
  ];

  return renderDrivonixEmailTemplate({
    preheader: `Booking #${data.bookingId} confirmed — OTP ${data.startOtp || ''}`,
    eyebrow: 'Booking Confirmation',
    title: `Booking Confirmed (#${data.bookingId})`,
    greeting: `Hi ${name},`,
    message:
      'Your acting driver booking is confirmed. Your PDF invoice is attached to this email. Please share the Start OTP with your driver when they arrive.',
    details,
    ctaLabel: 'Call Dispatch Support',
    ctaUrl: 'tel:+917799667934',
    note: 'Need to update your pickup time or address? Call +91 77996 67934 or email drivonix2@gmail.com.',
  });
}

export interface ValetBookingEmailData {
  customerName?: string;
  bookingId: string;
  eventType: string;
  eventDateTime: string;
  venueAddress: string;
  valetStaffCount: number;
  durationHours: number;
  supervisorIncluded?: boolean;
  totalAmount?: number;
}

export function renderValetBookingConfirmationEmailTemplate(
  data: ValetBookingEmailData,
): string {
  const name = data.customerName?.trim() || 'Valued Host';

  const details: EmailDetailRow[] = [
    { label: 'Booking ID', value: data.bookingId },
    { label: 'Event', value: data.eventType },
    { label: 'Date & Time', value: data.eventDateTime },
    { label: 'Valet Team', value: `${data.valetStaffCount} Uniformed Staff` },
    { label: 'Duration', value: `${data.durationHours} Hours` },
    {
      label: 'Supervision',
      value: data.supervisorIncluded === false ? 'Standard Desk' : 'On-Site Supervisor Included',
    },
    ...(typeof data.totalAmount === 'number'
      ? [{ label: 'Total Estimate', value: `₹${data.totalAmount.toLocaleString('en-IN')}` }]
      : []),
    { label: 'Venue', value: data.venueAddress, fullWidth: true },
  ];

  return renderDrivonixEmailTemplate({
    preheader: `Event Valet #${data.bookingId} confirmed for ${data.eventDateTime}.`,
    eyebrow: 'Valet Confirmation',
    title: `Event Valet Confirmed (#${data.bookingId})`,
    greeting: `Hi ${name},`,
    message:
      'Your event valet team is confirmed. Our supervisor and uniformed attendants will arrive 45 minutes before guest arrival.',
    details,
    ctaLabel: 'Contact Event Coordinator',
    ctaUrl: 'tel:+917799667934',
    note: 'Need to adjust valet count or gate instructions? Call +91 77996 67934 or email drivonix2@gmail.com.',
  });
}

export interface JobPostingEmailData {
  recipientRole: 'customer' | 'admin';
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  jobId: string;
  title: string;
  monthlySalary: number;
  hours?: number;
  joiningDate: string;
  validUntil: string;
  location?: string;
  jobType?: string;
  paymentAmount: number;
  paymentStatus: string;
}

export function renderJobPostingEmailTemplate(data: JobPostingEmailData): string {
  const isAdmin = data.recipientRole === 'admin';
  const customerLabel = data.customerName?.trim() || 'Valued Customer';

  const details: EmailDetailRow[] = [
    { label: 'Job Ref', value: data.jobId },
    { label: 'Job Title', value: data.title },
    {
      label: 'Monthly Salary',
      value: `₹${Number(data.monthlySalary || 0).toLocaleString('en-IN')} / month`,
    },
    { label: 'Daily Hours', value: data.hours ? `${data.hours} hrs / day` : 'Full Day' },
    { label: 'Joining Date', value: data.joiningDate },
    { label: 'Valid Until', value: data.validUntil },
    {
      label: 'Posting Fee',
      value: `₹${Number(data.paymentAmount || 0).toLocaleString('en-IN')} (${data.paymentStatus.toUpperCase()})`,
    },
    ...(data.jobType ? [{ label: 'Job Type', value: data.jobType.replace('_', ' ') }] : []),
    ...(isAdmin
      ? [
          {
            label: 'Customer',
            value: [customerLabel, data.customerPhone, data.customerEmail]
              .filter(Boolean)
              .join(' · '),
            fullWidth: true,
          },
        ]
      : []),
    ...(data.location
      ? [{ label: 'Location', value: data.location, fullWidth: true }]
      : []),
  ];

  return renderDrivonixEmailTemplate({
    preheader: isAdmin
      ? `New Job Posting #${data.jobId}: ${data.title}`
      : `Your DRIVONIX Job Posting #${data.jobId} is live.`,
    eyebrow: isAdmin ? 'Admin Alert · New Job Posting' : 'Job Posting Confirmation',
    title: isAdmin ? `New Job Posting (#${data.jobId})` : `Job Posting Live (#${data.jobId})`,
    greeting: isAdmin ? 'Hi Admin,' : `Hi ${customerLabel},`,
    message: isAdmin
      ? `A new customer job posting has been created by ${customerLabel} and broadcast to verified DRIVONIX drivers.`
      : 'Your driver job posting is now live and visible to verified DRIVONIX drivers for the next 30 days.',
    details,
    ctaLabel: isAdmin ? 'Open Admin Portal' : 'Call Support',
    ctaUrl: 'tel:+917799667934',
    note: isAdmin
      ? 'You can review or manage this job posting in the DRIVONIX Admin Portal under Job Postings.'
      : 'Need to edit your job details? Call +91 77996 67934 or reply to drivonix2@gmail.com.',
  });
}

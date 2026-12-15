import { NextRequest, NextResponse } from 'next/server';
import {
  DrivonixEmailOptions,
  renderDriverBookingConfirmationEmailTemplate,
  renderDrivonixEmailTemplate,
  renderValetBookingConfirmationEmailTemplate,
  renderWelcomeEmailTemplate,
} from '@/lib/emailTemplate';

export async function GET(request: NextRequest) {
  const preview = request.nextUrl.searchParams.get('preview');

  if (preview === 'welcome') {
    const html = renderWelcomeEmailTemplate({
      customerName: 'Charan Reddy',
      email: 'drivonix2@gmail.com',
      city: 'Hyderabad',
    });
    return new NextResponse(html, {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }

  if (preview === 'driver-booking') {
    const html = renderDriverBookingConfirmationEmailTemplate({
      customerName: 'Charan Reddy',
      bookingId: 'DRV-2026-1042',
      serviceType: 'local',
      tripType: 'round_trip',
      scheduledStartTime: '16 Dec 2026, 09:30 AM IST',
      durationLabel: '4 Hours',
      pickupAddress: '11-3-357/16/4/A, Parsigutta, Secunderabad, Hyderabad',
      dropAddress: 'Rajiv Gandhi International Airport, Shamshabad, Hyderabad',
      vehicleInfo: 'Sedan · Automatic (TS 09 AB 1234)',
      startOtp: '4829',
      totalAmount: 840,
    });
    return new NextResponse(html, {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }

  if (preview === 'valet-booking') {
    const html = renderValetBookingConfirmationEmailTemplate({
      customerName: 'Charan Reddy',
      bookingId: 'VLT-2026-308',
      eventType: 'Wedding Reception',
      eventDateTime: '20 Dec 2026, 06:30 PM – 11:30 PM IST',
      venueAddress: 'Taj Falaknuma Palace, Hyderabad, Telangana',
      valetStaffCount: 10,
      durationHours: 5,
      supervisorIncluded: true,
      totalAmount: 8850,
    });
    return new NextResponse(html, {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }

  if (preview === 'email') {
    const html = renderDrivonixEmailTemplate();
    return new NextResponse(html, {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }

  return NextResponse.json(
    {
      success: true,
      message: 'API is running!',
      emailPreviews: {
        default: '/api?preview=email',
        welcome: '/api?preview=welcome',
        driverBooking: '/api?preview=driver-booking',
        valetBooking: '/api?preview=valet-booking',
      },
    },
    { status: 200 },
  );
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as DrivonixEmailOptions;
    const html = renderDrivonixEmailTemplate(body);
    return NextResponse.json({ success: true, html }, { status: 200 });
  } catch {
    return NextResponse.json(
      { success: false, error: 'Invalid JSON payload for email template.' },
      { status: 400 },
    );
  }
}

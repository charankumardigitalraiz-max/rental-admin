'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRentalStore } from '@/store/useRentalStore';
import { useDriverBookingStore } from '@/store/useDriverBookingStore';
import {
  ArrowLeft,
  Phone,
  Mail,
  Loader2,
  ExternalLink,
  Navigation,
  MapPin,
  Camera,
  Eye,
  X,
  Clock,
  CheckCircle2,
  Car,
  UserX,
} from 'lucide-react';
import { RejectedDriver } from '@/types';
import GoogleRouteMap, { MapLocationPoint } from '@/components/admin/common/GoogleRouteMap';
import { SmartAvatar } from '@/components/ui/SmartAvatar';

interface DriverBookingDetailsViewProps {
  bookingId?: string;
}

const getStatusBadgeClasses = (status: string) => {
  switch (status) {
    case 'Completed':
      return 'bg-[#10b981]/10 text-[#10b981]';
    case 'Searching Driver':
      return 'bg-[#f59e0b]/10 text-[#d97706]';
    case 'Cancelled':
    case 'Rejected':
      return 'bg-[#ef4444]/10 text-[#dc2626]';
    default:
      return 'bg-[#023526]/10 text-[#023526]';
  }
};

export default function DriverBookingDetailsView({ bookingId }: DriverBookingDetailsViewProps = {}) {
  const router = useRouter();
  const {
    driverBookings: rentalBookings,
    drivers: rentalDrivers,
    selectedDriverBookingId,
    setActiveTab,
  } = useRentalStore();

  const {
    driverBookings,
    selectedBooking,
    availableDrivers,
    isLoading,
    fetchDriverBookingById,
    fetchAvailableDrivers,
  } = useDriverBookingStore();

  const targetId = bookingId || selectedDriverBookingId;

  const [selectedPhoto, setSelectedPhoto] = React.useState<{
    url: string;
    title: string;
    description: string;
    time?: string;
  } | null>(null);

  const [selectedMapLocation, setSelectedMapLocation] = React.useState<{
    mode: 'place' | 'route';
    title: string;
    address: string;
    points: MapLocationPoint[];
    origin?: string;
    destination?: string;
    waypoints?: string[];
    type: 'pickup' | 'stopover' | 'destination' | 'route';
  } | null>(null);

  useEffect(() => {
    if (targetId) {
      fetchDriverBookingById(targetId);
    }
  }, [targetId, fetchDriverBookingById]);

  useEffect(() => {
    if (availableDrivers.length === 0) {
      fetchAvailableDrivers();
    }
  }, [availableDrivers.length, fetchAvailableDrivers]);

  const getDriverInfo = (driverId: string, preloadedDriver?: RejectedDriver['driver']) => {
    if (preloadedDriver && (preloadedDriver.name || preloadedDriver.firstName)) {
      return preloadedDriver;
    }
    const foundAvail = availableDrivers.find((d) => d.id === driverId);
    if (foundAvail) {
      return {
        _id: foundAvail.id,
        driverId: foundAvail.id,
        name: foundAvail.name,
        phone: foundAvail.phone,
        profilePicture: foundAvail.avatar,
        avatar: foundAvail.avatar,
        rating: foundAvail.rating,
        status: foundAvail.status,
      };
    }
    const foundRental = rentalDrivers?.find((d) => d.id === driverId);
    if (foundRental) {
      return {
        _id: foundRental.id,
        driverId: foundRental.id,
        name: foundRental.name,
        phone: foundRental.phone,
        profilePicture: foundRental.avatar,
        avatar: foundRental.avatar,
        rating: foundRental.rating,
        status: foundRental.status,
      };
    }
    return preloadedDriver;
  };

  const booking =
    (selectedBooking &&
    (selectedBooking.id === targetId ||
      selectedBooking.bookingNumber === targetId ||
      selectedBooking._id === targetId)
      ? selectedBooking
      : null) ||
    driverBookings.find(
      (b) => b.id === targetId || b.bookingNumber === targetId || b._id === targetId
    ) ||
    rentalBookings.find(
      (b) => b.id === targetId || b.bookingNumber === targetId || b._id === targetId
    ) ||
    selectedBooking ||
    driverBookings[0] ||
    rentalBookings[0];

  if (!booking) {
    return (
      <div className="card-white p-10 text-center max-w-lg mx-auto my-12 space-y-3">
        {isLoading ? (
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-[#023526]" />
            <p className="text-sm text-[#6b7280]">Loading booking details...</p>
          </div>
        ) : (
          <>
            <p className="text-sm font-medium text-[#374151]">Booking record not found.</p>
            <button
              onClick={() => router.back()}
              className="text-sm font-medium text-[#023526] hover:underline cursor-pointer"
            >
              Back to bookings
            </button>
          </>
        )}
      </div>
    );
  }

  const timelineSteps = [
    { label: 'Booking Created', timestamp: booking.timeline.created, done: true },
    { label: 'Searching Driver', timestamp: booking.timeline.searching, done: !!booking.timeline.searching },
    { label: 'Driver Accepted', timestamp: booking.timeline.accepted, done: !!booking.timeline.accepted },
    { label: 'Driver Assigned', timestamp: booking.timeline.assigned, done: !!booking.timeline.assigned },
    { label: 'Driver Arrived', timestamp: booking.timeline.arrived, done: !!booking.timeline.arrived },
    { label: 'Service Started', timestamp: booking.timeline.started, done: !!booking.timeline.started },
    { label: 'Service Completed', timestamp: booking.timeline.completed, done: !!booking.timeline.completed },
  ];

  const isBookingRejected =
    booking.status === 'Rejected' ||
    Boolean(booking.rejectedDrivers && booking.rejectedDrivers.length > 0);

  const openFullRoute = () => {
    const pickupHasCoords = booking.pickupCoordinates && booking.pickupCoordinates.length >= 2;
    const destHasCoords = booking.destinationCoordinates && booking.destinationCoordinates.length >= 2;
    const originPoint = pickupHasCoords
      ? `${booking.pickupCoordinates![1]},${booking.pickupCoordinates![0]}`
      : booking.pickupLocation;
    const destinationPoint = destHasCoords
      ? `${booking.destinationCoordinates![1]},${booking.destinationCoordinates![0]}`
      : booking.destinationLocation;
    const waypoints = (booking.stopovers || [])
      .map((s) =>
        s.coordinates && s.coordinates.length >= 2
          ? `${s.coordinates[1]},${s.coordinates[0]}`
          : s.address
      )
      .filter(Boolean) as string[];

    const points: MapLocationPoint[] = [
      {
        label: 'P',
        title: 'Pickup Location',
        address: booking.pickupLocation,
        lat: pickupHasCoords ? booking.pickupCoordinates![1] : undefined,
        lng: pickupHasCoords ? booking.pickupCoordinates![0] : undefined,
        type: 'pickup',
      },
      ...(booking.stopovers || []).map((s, idx) => ({
        label: String(idx + 1),
        title: `Stopover ${idx + 1}`,
        address:
          s.address ||
          (s.coordinates && s.coordinates.length >= 2
            ? `${s.coordinates[1]}, ${s.coordinates[0]}`
            : `Stopover ${idx + 1}`),
        lat: s.coordinates && s.coordinates.length >= 2 ? s.coordinates[1] : undefined,
        lng: s.coordinates && s.coordinates.length >= 2 ? s.coordinates[0] : undefined,
        type: 'stopover' as const,
      })),
      {
        label: 'D',
        title: 'Destination Location',
        address: booking.destinationLocation,
        lat: destHasCoords ? booking.destinationCoordinates![1] : undefined,
        lng: destHasCoords ? booking.destinationCoordinates![0] : undefined,
        type: 'destination',
      },
    ];

    setSelectedMapLocation({
      mode: 'route',
      title: 'Full Trip Route',
      address: `${booking.pickupLocation} → ${booking.destinationLocation}`,
      points,
      origin: originPoint,
      destination: destinationPoint,
      waypoints,
      type: 'route',
    });
  };

  const openPointMap = (
    type: 'pickup' | 'stopover' | 'destination',
    label: string,
    title: string,
    address: string,
    coords?: number[]
  ) => {
    const hasCoords = coords && coords.length >= 2;
    setSelectedMapLocation({
      mode: 'place',
      title,
      address,
      points: [
        {
          label,
          title,
          address,
          lat: hasCoords ? coords![1] : undefined,
          lng: hasCoords ? coords![0] : undefined,
          type,
        },
      ],
      type,
    });
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Page Header — clean dropx-admin style (no heavy box) */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#e5e7eb] bg-white text-[#4b5563] hover:bg-[#f9fafb] hover:text-[#111827] transition-colors cursor-pointer"
            title="Back"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-lg font-medium tracking-tight text-[#111827]">
                Booking #{booking.bookingNumber || booking.bookingId || booking.id || 'N/A'}
              </h1>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${getStatusBadgeClasses(
                  booking.status
                )}`}
              >
                {booking.status}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[#6b7280]">
              {booking.bookingType} Driver Service · Placed on {booking.timeline.created}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {booking.pickupLocation && booking.destinationLocation && (
            <button
              type="button"
              onClick={openFullRoute}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white px-3.5 py-2 text-sm font-medium text-[#374151] hover:bg-[#f9fafb] transition-colors cursor-pointer"
            >
              <Navigation className="h-4 w-4 text-[#6b7280]" />
              <span>View Route</span>
            </button>
          )}
          {booking.driverName ? (
            <Link
              href={booking.driverId ? `/admin/drivers/${booking.driverId}` : '/admin/drivers'}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#023526] px-3.5 py-2 text-sm font-medium text-white hover:bg-[#034834] transition-colors"
            >
              <span>Driver Profile</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setActiveTab('driver-requests')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#023526] px-3.5 py-2 text-sm font-medium text-white hover:bg-[#034834] transition-colors cursor-pointer"
            >
              <span>Assign Driver</span>
            </button>
          )}
        </div>
      </div>

      {/* Main 3-Column Grid (dropx-admin Orders Details pattern) */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left 2 Columns */}
        <div className="space-y-6 lg:col-span-2">
          {/* Trip Summary & Fare Card */}
          <div className="card-white overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5e7eb] bg-white">
              <h2 className="text-base font-semibold text-[#111827]">Trip Summary</h2>
              <span className="inline-flex items-center rounded-full bg-[#023526]/10 px-2.5 py-0.5 text-xs font-medium text-[#023526]">
                {booking.bookingType} Service
              </span>
            </div>

            {/* 4-column summary metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#e5e7eb] border-b border-[#e5e7eb]">
              <div className="px-5 py-3.5">
                <p className="text-xs text-[#6b7280]">Service</p>
                <p className="mt-1 text-sm font-semibold text-[#111827]">
                  {booking.bookingType} Driver
                </p>
              </div>
              <div className="px-5 py-3.5">
                <p className="text-xs text-[#6b7280]">Date</p>
                <p className="mt-1 text-sm font-semibold text-[#111827]">
                  {booking.bookingDate}
                </p>
              </div>
              <div className="px-5 py-3.5">
                <p className="text-xs text-[#6b7280]">Start Time</p>
                <p className="mt-1 text-sm font-semibold text-[#111827]">
                  {booking.bookingTime}
                </p>
              </div>
              <div className="px-5 py-3.5">
                <p className="text-xs text-[#6b7280]">Duration</p>
                <p className="mt-1 text-sm font-semibold text-[#111827]">
                  {booking.durationHours} Hours Base
                </p>
              </div>
            </div>

            {/* Fare Breakdown */}
            <div className="px-5 py-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-[#4b5563]">Base Fare ({booking.bookingType})</span>
                <span className="font-medium text-[#111827]">₹{booking.pricing.baseAmount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#4b5563]">Duration Charge ({booking.durationHours}h)</span>
                <span className="font-medium text-[#111827]">₹{booking.pricing.durationCharge}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#4b5563]">Vehicle Type Charge</span>
                <span className="font-medium text-[#111827]">₹{booking.pricing.typeCharge}</span>
              </div>
              {booking.pricing.discount > 0 && (
                <div className="flex justify-between text-[#059669]">
                  <span>Promo Discount</span>
                  <span className="font-medium">-₹{booking.pricing.discount}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#4b5563]">GST Tax (18%)</span>
                <span className="font-medium text-[#111827]">₹{booking.pricing.tax}</span>
              </div>
            </div>

            {/* Total Paid Highlight Bar */}
            <div className="mx-5 mb-4 rounded-xl bg-[#023526] px-4 py-3.5 flex items-center justify-between text-white">
              <div>
                <p className="text-xs text-white/75">Total Customer Paid</p>
                <p className="text-[11px] text-white/60">All taxes & charges included</p>
              </div>
              <span className="text-xl font-semibold">
                ₹{booking.pricing.totalCustomerAmount.toLocaleString('en-IN')}
              </span>
            </div>

            {/* Payout Split Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 px-5 pb-5">
              <div className="rounded-xl bg-[#10b981]/10 px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-[#065f46]">Driver Payout</p>
                  <p className="text-[11px] text-[#047857]/80">80% share</p>
                </div>
                <span className="text-base font-semibold text-[#065f46]">
                  ₹{booking.pricing.driverEarnings.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="rounded-xl bg-[#f3f4f6] px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-[#374151]">Platform Margin</p>
                  <p className="text-[11px] text-[#6b7280]">20% share</p>
                </div>
                <span className="text-base font-semibold text-[#111827]">
                  ₹{booking.pricing.platformCommission.toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          </div>

          {/* Route & Locations Card */}
          <div className="card-white">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5e7eb]">
              <h2 className="text-base font-semibold text-[#111827]">Route & Locations</h2>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  booking.stopovers && booking.stopovers.length > 0
                    ? 'bg-[#f59e0b]/10 text-[#d97706]'
                    : 'bg-[#10b981]/10 text-[#10b981]'
                }`}
              >
                {booking.stopovers && booking.stopovers.length > 0
                  ? `${booking.stopovers.length} Stopover${booking.stopovers.length > 1 ? 's' : ''}`
                  : 'Direct Route'}
              </span>
            </div>

            <div className="divide-y divide-[#f3f4f6]">
              {/* Pickup */}
              <div className="flex items-start justify-between gap-4 px-5 py-4">
                <div className="flex items-start gap-3 min-w-0">
                  <span className="mt-1 h-2.5 w-2.5 rounded-full bg-[#10b981] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#6b7280]">Pickup Location</p>
                    <p className="mt-0.5 text-sm font-medium text-[#111827] leading-snug">
                      {booking.pickupLocation || 'Not specified'}
                    </p>
                  </div>
                </div>
                {booking.pickupLocation && (
                  <button
                    type="button"
                    onClick={() =>
                      openPointMap(
                        'pickup',
                        'P',
                        'Pickup Location',
                        booking.pickupLocation,
                        booking.pickupCoordinates
                      )
                    }
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#e5e7eb] px-2.5 py-1 text-xs font-medium text-[#374151] hover:bg-[#f9fafb] transition-colors cursor-pointer"
                  >
                    <MapPin className="h-3.5 w-3.5 text-[#10b981]" />
                    <span>Map</span>
                  </button>
                )}
              </div>

              {/* Stopovers */}
              {booking.stopovers &&
                booking.stopovers.map((stop, idx) => {
                  const hasCoords = stop.coordinates && stop.coordinates.length >= 2;
                  const addr =
                    stop.address ||
                    (hasCoords
                      ? `${stop.coordinates![1]}, ${stop.coordinates![0]}`
                      : `Stopover ${idx + 1}`);
                  return (
                    <div key={idx} className="flex items-start justify-between gap-4 px-5 py-4">
                      <div className="flex items-start gap-3 min-w-0">
                        <span className="mt-1 h-2.5 w-2.5 rounded-full bg-[#f59e0b] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[#6b7280]">Stopover {idx + 1}</p>
                          <p className="mt-0.5 text-sm font-medium text-[#111827] leading-snug">
                            {stop.address || addr}
                          </p>
                          {hasCoords && (
                            <p className="mt-0.5 text-xs text-[#9ca3af]">
                              {stop.coordinates![1]?.toFixed(4)}, {stop.coordinates![0]?.toFixed(4)}
                            </p>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          openPointMap(
                            'stopover',
                            String(idx + 1),
                            `Stopover ${idx + 1}`,
                            addr,
                            stop.coordinates
                          )
                        }
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#e5e7eb] px-2.5 py-1 text-xs font-medium text-[#374151] hover:bg-[#f9fafb] transition-colors cursor-pointer"
                      >
                        <MapPin className="h-3.5 w-3.5 text-[#f59e0b]" />
                        <span>Map</span>
                      </button>
                    </div>
                  );
                })}

              {/* Destination */}
              <div className="flex items-start justify-between gap-4 px-5 py-4">
                <div className="flex items-start gap-3 min-w-0">
                  <span className="mt-1 h-2.5 w-2.5 rounded-full bg-[#ef4444] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#6b7280]">Destination Location</p>
                    <p className="mt-0.5 text-sm font-medium text-[#111827] leading-snug">
                      {booking.destinationLocation || 'Not specified'}
                    </p>
                  </div>
                </div>
                {booking.destinationLocation && (
                  <button
                    type="button"
                    onClick={() =>
                      openPointMap(
                        'destination',
                        'D',
                        'Destination Location',
                        booking.destinationLocation,
                        booking.destinationCoordinates
                      )
                    }
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#e5e7eb] px-2.5 py-1 text-xs font-medium text-[#374151] hover:bg-[#f9fafb] transition-colors cursor-pointer"
                  >
                    <MapPin className="h-3.5 w-3.5 text-[#ef4444]" />
                    <span>Map</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Handover Verification Photo Card */}
          <div className="card-white">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5e7eb]">
              <div>
                <h2 className="text-base font-semibold text-[#111827]">Handover Verification</h2>
                <p className="text-xs text-[#6b7280] mt-0.5">
                  Driver verified with customer and vehicle at trip start
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  booking.startTripPhoto
                    ? 'bg-[#10b981]/10 text-[#10b981]'
                    : 'bg-[#f3f4f6] text-[#6b7280]'
                }`}
              >
                {booking.startTripPhoto ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Verified</span>
                  </>
                ) : (
                  'Pending Start'
                )}
              </span>
            </div>

            <div className="p-5 space-y-3">
              {booking.startTripPhoto ? (
                <div className="relative h-56 w-full rounded-xl overflow-hidden bg-[#f3f4f6] group">
                  <img
                    src={booking.startTripPhoto}
                    alt="Trip Start with Customer & Vehicle"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200 cursor-pointer"
                    onClick={() =>
                      setSelectedPhoto({
                        url: booking.startTripPhoto!,
                        title: 'Trip Start Handover Photo',
                        description: `Driver verified with customer (${booking.customerName}) and vehicle (${booking.vehicleInfo.model})`,
                        time: booking.startTripPhotoTime || booking.timeline.started || booking.bookingTime,
                      })
                    }
                  />
                  <div
                    onClick={() =>
                      setSelectedPhoto({
                        url: booking.startTripPhoto!,
                        title: 'Trip Start Handover Photo',
                        description: `Driver verified with customer (${booking.customerName}) and vehicle (${booking.vehicleInfo.model})`,
                        time: booking.startTripPhotoTime || booking.timeline.started || booking.bookingTime,
                      })
                    }
                    className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer"
                  >
                    <span className="px-3.5 py-1.5 text-xs font-medium bg-white text-[#111827] rounded-lg shadow-sm inline-flex items-center gap-1.5">
                      <Eye className="h-3.5 w-3.5" />
                      <span>Zoom Photo</span>
                    </span>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-[#d1d5db] px-4 py-6 flex items-center justify-center gap-3 text-center">
                  <Camera className="h-5 w-5 text-[#9ca3af] shrink-0" />
                  <p className="text-sm text-[#6b7280]">
                    Start handover photo will appear once captured at trip start.
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between text-xs text-[#6b7280] pt-1">
                <span>Capture Timestamp</span>
                <span className="text-[#111827]">
                  {booking.startTripPhotoTime ||
                    booking.timeline.started ||
                    (booking.status === 'Service Started' || booking.status === 'Completed'
                      ? booking.bookingTime
                      : 'Pending')}
                </span>
              </div>
            </div>
          </div>

          {/* Rejected Drivers Card (conditional) */}
          {booking.rejectedDrivers && booking.rejectedDrivers.length > 0 && (
            <div className="card-white overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5e7eb]">
                <div className="flex items-center gap-2">
                  <UserX className="h-4 w-4 text-[#ef4444]" />
                  <h2 className="text-base font-semibold text-[#111827]">Rejected Drivers</h2>
                </div>
                <span className="inline-flex items-center rounded-full bg-[#ef4444]/10 px-2.5 py-0.5 text-xs font-medium text-[#dc2626]">
                  {booking.rejectedDrivers.length} Rejected
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#e5e7eb] bg-[#f9fafb]">
                      <th className="px-5 py-3 text-left text-xs font-medium text-[#6b7280]">Driver</th>
                      <th className="px-5 py-3 text-left text-xs font-medium text-[#6b7280]">Reason</th>
                      <th className="px-5 py-3 text-left text-xs font-medium text-[#6b7280]">Time</th>
                      <th className="px-5 py-3 text-right text-xs font-medium text-[#6b7280]">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {booking.rejectedDrivers.map((rej, idx) => {
                      const driverObj = getDriverInfo(rej.driverId, rej.driver);
                      const driverName =
                        driverObj?.name ||
                        [driverObj?.firstName, driverObj?.lastName].filter(Boolean).join(' ') ||
                        `Driver (${rej.driverId?.slice(-6) || 'N/A'})`;
                      const driverAvatar = driverObj?.avatar || driverObj?.profilePicture;
                      const rejectFormattedTime = rej.rejectTime
                        ? new Date(rej.rejectTime).toLocaleString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : '—';

                      return (
                        <tr
                          key={rej._id || idx}
                          className="border-b border-[#f3f4f6] last:border-0 hover:bg-[#f9fafb]"
                        >
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <SmartAvatar
                                name={driverName}
                                src={driverAvatar}
                                gradient="indigo"
                                size="sm"
                                fallback="D"
                              />
                              <div className="min-w-0">
                                <p className="font-medium text-[#111827] truncate">{driverName}</p>
                                {driverObj?.phone && (
                                  <p className="text-xs text-[#6b7280]">{driverObj.phone}</p>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-3.5 text-[#374151]">
                            {rej.reason || 'Driver declined the ride'}
                          </td>
                          <td className="px-5 py-3.5 text-xs text-[#6b7280] whitespace-nowrap">
                            {rejectFormattedTime}
                          </td>
                          <td className="px-5 py-3.5 text-right whitespace-nowrap">
                            {rej.driverId && (
                              <Link
                                href={`/admin/drivers/${rej.driverId}`}
                                className="text-xs font-medium text-[#023526] hover:underline"
                              >
                                View
                              </Link>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Right Column — Clean info cards (dropx-admin Orders Details sidebar) */}
        <div className="space-y-6">
          {/* Customer Card */}
          <div className="card-white">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5e7eb]">
              <h2 className="text-base font-semibold text-[#111827]">Customer</h2>
              <Link
                href={
                  booking.customerId
                    ? `/admin/customers/${booking.customerId}`
                    : booking.userId
                      ? `/admin/customers/${booking.userId}`
                      : '/admin/customers'
                }
                className="text-xs font-medium text-[#023526] hover:underline inline-flex items-center gap-1"
              >
                <span>Profile</span>
                <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
            <div className="p-5 space-y-4">
              <div className="flex items-center gap-3">
                <SmartAvatar
                  name={booking.customerName}
                  src={booking.customerAvatar}
                  gradient="sky"
                  size="md"
                  className="h-11 w-11"
                />
                <div className="min-w-0">
                  <p className="font-semibold text-[#111827] truncate">{booking.customerName}</p>
                  <p className="text-xs text-[#6b7280]">Verified Customer</p>
                </div>
              </div>
              <div className="space-y-2 pt-3 border-t border-[#f3f4f6] text-sm">
                <a
                  href={booking.customerPhone ? `tel:${booking.customerPhone}` : undefined}
                  className="flex items-center gap-2 text-[#4b5563] hover:text-[#111827]"
                >
                  <Phone className="h-4 w-4 text-[#9ca3af] shrink-0" />
                  <span className="truncate">{booking.customerPhone || '—'}</span>
                </a>
                <a
                  href={booking.customerEmail ? `mailto:${booking.customerEmail}` : undefined}
                  className="flex items-center gap-2 text-[#4b5563] hover:text-[#111827]"
                >
                  <Mail className="h-4 w-4 text-[#9ca3af] shrink-0" />
                  <span className="truncate">{booking.customerEmail || '—'}</span>
                </a>
              </div>
            </div>
          </div>

          {/* Assigned Driver Card */}
          <div className="card-white">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5e7eb]">
              <h2 className="text-base font-semibold text-[#111827]">Assigned Driver</h2>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  booking.driverName
                    ? 'bg-[#10b981]/10 text-[#10b981]'
                    : 'bg-[#f59e0b]/10 text-[#d97706]'
                }`}
              >
                {booking.driverName ? 'Assigned' : 'Unassigned'}
              </span>
            </div>
            <div className="p-5">
              {booking.driverName ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <SmartAvatar
                      name={booking.driverName}
                      src={booking.driverAvatar}
                      gradient="emerald"
                      size="md"
                      fallback="D"
                      className="h-11 w-11"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-[#111827] truncate">{booking.driverName}</p>
                      <p className="text-xs text-[#6b7280]">
                        <span className="text-[#f59e0b]">★</span> {booking.driverRating || '4.9'} rating
                      </p>
                    </div>
                  </div>
                  <div className="space-y-2 pt-3 border-t border-[#f3f4f6] text-sm">
                    <a
                      href={booking.driverPhone ? `tel:${booking.driverPhone}` : undefined}
                      className="flex items-center gap-2 text-[#4b5563] hover:text-[#111827]"
                    >
                      <Phone className="h-4 w-4 text-[#9ca3af] shrink-0" />
                      <span>{booking.driverPhone || 'No phone'}</span>
                    </a>
                  </div>
                  <Link
                    href={booking.driverId ? `/admin/drivers/${booking.driverId}` : '/admin/drivers'}
                    className="block w-full rounded-lg bg-[#023526] py-2 text-center text-sm font-medium text-white hover:bg-[#034834] transition-colors"
                  >
                    View Driver Profile
                  </Link>
                </div>
              ) : (
                <div className="space-y-3 text-center py-2">
                  <p
                    className={`text-sm ${
                      isBookingRejected ? 'text-[#dc2626]' : 'text-[#6b7280]'
                    }`}
                  >
                    {isBookingRejected
                      ? 'Ride was declined by driver. No driver assigned.'
                      : 'No driver has been assigned to this booking yet.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('driver-requests')}
                    className="w-full rounded-lg bg-[#023526] py-2 text-sm font-medium text-white hover:bg-[#034834] transition-colors cursor-pointer"
                  >
                    Go to Dispatch Center
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Vehicle Card */}
          <div className="card-white">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5e7eb]">
              <h2 className="text-base font-semibold text-[#111827]">Vehicle</h2>
              <Car className="h-4 w-4 text-[#9ca3af]" />
            </div>
            <div className="p-5 space-y-2.5 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-[#6b7280]">Model</span>
                <span className="font-medium text-[#111827] text-right">
                  {booking.vehicleInfo.model || 'Unknown'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#6b7280]">Plate Number</span>
                <span className="font-medium text-[#111827]">
                  {booking.vehicleInfo.plateNumber || 'N/A'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#6b7280]">Body Type</span>
                <span className="text-[#374151]">{booking.vehicleInfo.type || '—'}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#6b7280]">Fuel / Trans</span>
                <span className="text-[#374151]">
                  {booking.vehicleInfo.fuelType || '—'} · {booking.vehicleInfo.transmission || '—'}
                </span>
              </div>
            </div>
          </div>

          {/* Timeline Card */}
          <div className="card-white">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5e7eb]">
              <h2 className="text-base font-semibold text-[#111827]">Timeline</h2>
              <Clock className="h-4 w-4 text-[#9ca3af]" />
            </div>
            <div className="p-5">
              <ol className="relative space-y-4 border-l border-[#e5e7eb] pl-5">
                {timelineSteps.map((step, idx) => (
                  <li key={idx} className="relative">
                    <span
                      className={`absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full ring-4 ring-white ${
                        step.done ? 'bg-[#023526]' : 'bg-[#d1d5db]'
                      }`}
                    />
                    <p
                      className={`text-sm leading-none ${
                        step.done ? 'font-medium text-[#111827]' : 'text-[#9ca3af]'
                      }`}
                    >
                      {step.label}
                    </p>
                    <p className="mt-1 text-xs text-[#6b7280]">
                      {step.timestamp || 'Pending'}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>

      {/* Google Maps Location / Route Modal */}
      {selectedMapLocation &&
        (() => {
          const mapsApiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
          const isRoute = selectedMapLocation.mode === 'route';
          const waypointsParam =
            selectedMapLocation.waypoints && selectedMapLocation.waypoints.length > 0
              ? selectedMapLocation.waypoints.join('|')
              : '';

          const firstPt = selectedMapLocation.points[0];
          const mapQuery =
            firstPt?.lat !== undefined && firstPt?.lng !== undefined
              ? `${firstPt.lat},${firstPt.lng}`
              : selectedMapLocation.address;

          let embedSrc = '';
          let externalUrl = '';

          if (isRoute && selectedMapLocation.origin && selectedMapLocation.destination) {
            if (mapsApiKey) {
              embedSrc = `https://www.google.com/maps/embed/v1/directions?key=${encodeURIComponent(
                mapsApiKey
              )}&origin=${encodeURIComponent(
                selectedMapLocation.origin
              )}&destination=${encodeURIComponent(selectedMapLocation.destination)}${
                waypointsParam ? `&waypoints=${encodeURIComponent(waypointsParam)}` : ''
              }&mode=driving`;
            } else {
              embedSrc = `https://maps.google.com/maps?saddr=${encodeURIComponent(
                selectedMapLocation.origin
              )}&daddr=${encodeURIComponent(selectedMapLocation.destination)}&output=embed`;
            }
            externalUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
              selectedMapLocation.origin
            )}&destination=${encodeURIComponent(selectedMapLocation.destination)}${
              waypointsParam ? `&waypoints=${encodeURIComponent(waypointsParam)}` : ''
            }&travelmode=driving`;
          } else {
            embedSrc = mapsApiKey
              ? `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(
                  mapsApiKey
                )}&q=${encodeURIComponent(mapQuery)}`
              : `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&output=embed`;
            externalUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
              mapQuery
            )}`;
          }

          return (
            <div
              onClick={() => setSelectedMapLocation(null)}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-2xl shadow-xl w-full max-w-3xl flex flex-col border border-[#e5e7eb] overflow-hidden max-h-[90vh]"
              >
                <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5e7eb]">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-base text-[#111827]">
                        {selectedMapLocation.title}
                      </h3>
                      {isRoute &&
                        selectedMapLocation.waypoints &&
                        selectedMapLocation.waypoints.length > 0 && (
                          <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-[#f59e0b]/10 text-[#d97706]">
                            {selectedMapLocation.waypoints.length} Stopover
                            {selectedMapLocation.waypoints.length > 1 ? 's' : ''}
                          </span>
                        )}
                    </div>
                    <p className="text-xs text-[#6b7280] truncate mt-0.5">
                      {selectedMapLocation.address}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedMapLocation(null)}
                    className="p-1.5 text-[#9ca3af] hover:text-[#374151] rounded-lg hover:bg-[#f3f4f6] transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="w-full h-[440px] bg-[#f3f4f6] relative">
                  <GoogleRouteMap
                    mode={selectedMapLocation.mode}
                    points={selectedMapLocation.points}
                    fallbackEmbedSrc={embedSrc}
                  />
                </div>

                <div className="px-5 py-3 border-t border-[#e5e7eb] bg-[#f9fafb] flex flex-wrap items-center justify-between gap-2 text-xs">
                  {isRoute ? (
                    <div className="flex flex-wrap items-center gap-4 text-[#4b5563]">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#10b981]" />
                        Pickup
                      </span>
                      {selectedMapLocation.waypoints &&
                        selectedMapLocation.waypoints.length > 0 && (
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-[#f59e0b]" />
                            Stopover{selectedMapLocation.waypoints.length > 1 ? 's' : ''}
                          </span>
                        )}
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#ef4444]" />
                        Destination
                      </span>
                    </div>
                  ) : (
                    <span className="text-[#6b7280] truncate max-w-md">
                      {selectedMapLocation.address}
                    </span>
                  )}
                  <a
                    href={externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#023526] hover:bg-[#034834] text-white font-medium transition-colors shrink-0"
                  >
                    <span>Open in Google Maps</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>
          );
        })()}

      {/* Lightbox / Zoom Modal for Handover Photos */}
      {selectedPhoto && (
        <div
          onClick={() => setSelectedPhoto(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-xl w-full max-w-2xl flex flex-col border border-[#e5e7eb] overflow-hidden max-h-[92vh]"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5e7eb]">
              <h3 className="font-semibold text-base text-[#111827]">{selectedPhoto.title}</h3>
              <button
                type="button"
                onClick={() => setSelectedPhoto(null)}
                className="p-1 text-[#9ca3af] hover:text-[#374151] rounded-lg hover:bg-[#f3f4f6] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 bg-[#111827] flex items-center justify-center overflow-hidden">
              <img
                src={selectedPhoto.url}
                alt={selectedPhoto.title}
                className="max-h-[60vh] w-auto max-w-full rounded-lg object-contain"
              />
            </div>
            <div className="px-5 py-3 border-t border-[#e5e7eb] bg-[#f9fafb] flex items-center justify-between gap-3 text-xs">
              <span className="text-[#6b7280]">{selectedPhoto.description}</span>
              {selectedPhoto.time && (
                <span className="text-[#111827] shrink-0">{selectedPhoto.time}</span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

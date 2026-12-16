'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRentalStore } from '@/store/useRentalStore';
import { useDriverBookingStore } from '@/store/useDriverBookingStore';
import {
  ArrowLeft,
  CalendarCheck,
  User,
  Car,
  MapPin,
  Clock,
  DollarSign,
  CheckCircle2,
  ShieldCheck,
  Phone,
  Mail,
  Receipt,
  RotateCcw,
  Loader2,
  UserX,
  ExternalLink,
  AlertTriangle,
  XCircle,
  Navigation,
  Sparkles,
  Calendar,
  Fuel,
  Gauge,
  Camera,
  Eye,
  X,
} from 'lucide-react';
import { RejectedDriver } from '@/types';
import GoogleRouteMap, { MapLocationPoint } from '@/components/admin/common/GoogleRouteMap';

interface DriverBookingDetailsViewProps {
  bookingId?: string;
}

export default function DriverBookingDetailsView({ bookingId }: DriverBookingDetailsViewProps = {}) {
  const router = useRouter();
  const {
    driverBookings: rentalBookings,
    drivers: rentalDrivers,
    selectedDriverBookingId,
    setActiveTab,
    setSelectedDriverId,
    setSelectedCustomerId,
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
    (selectedBooking && (selectedBooking.id === targetId || selectedBooking.bookingNumber === targetId || selectedBooking._id === targetId) ? selectedBooking : null) ||
    driverBookings.find((b) => b.id === targetId || b.bookingNumber === targetId || b._id === targetId) ||
    rentalBookings.find((b) => b.id === targetId || b.bookingNumber === targetId || b._id === targetId) ||
    selectedBooking ||
    driverBookings[0] ||
    rentalBookings[0];

  const cardShadowClass =
    'shadow-[0_2px_8px_-1px_rgba(15,23,42,0.10),0_1px_3px_0_rgba(15,23,42,0.06)] border border-slate-200/90';

  if (!booking) {
    return (
      <div className={`card-white p-8 text-center text-slate-500 max-w-xl mx-auto my-12 space-y-3 ${cardShadowClass}`}>
        {isLoading ? (
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
            <p className="text-xs font-semibold text-slate-600">Loading booking details from database...</p>
          </div>
        ) : (
          <>
            <p className="text-sm font-semibold">Booking record not found.</p>
            <button onClick={() => router.back()} className="text-primary font-bold underline text-xs">
              Back to Bookings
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

  return (
    <div className="space-y-4 pb-10 max-w-6xl mx-auto">
      {/* Top Header Navigation Card */}
      <div className={`card-white p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3 ${cardShadowClass}`}>
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="text-xs font-bold text-slate-700 hover:text-slate-900 flex items-center gap-2 bg-slate-50 hover:bg-slate-100 border border-slate-200/90 px-3 py-1.5 rounded-lg shadow-2xs transition-all cursor-pointer active:scale-98"
          >
            <ArrowLeft className="w-4 h-4 text-slate-500" />
            <span>Back</span>
          </button>
          <div className="h-6 w-px bg-slate-200" />
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight font-mono leading-none">
                {booking.bookingNumber || booking.bookingId || booking.id || 'N/A'}
              </h2>
              <span className="text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded uppercase tracking-wider">
                {booking.bookingType}
              </span>
            </div>
            <span className="text-xs text-slate-500 font-medium mt-0.5 block">
              Driver Booking Details
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 ml-auto sm:ml-0">
          <div className="hidden sm:flex items-center gap-1.5 text-xs font-bold text-slate-900 bg-slate-50 border border-slate-200/80 px-3 py-1.5 rounded-lg shadow-2xs">
            <span className="text-slate-500 font-medium">Total:</span>
            <span className="text-emerald-800 font-mono">₹{booking.pricing.totalCustomerAmount.toLocaleString('en-IN')}</span>
          </div>

          <span
            className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs border ${booking.status === 'Completed'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : booking.status === 'Searching Driver'
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : booking.status === 'Cancelled' || booking.status === 'Rejected'
                  ? 'bg-rose-50 text-rose-800 border-rose-200'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200'
              }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${booking.status === 'Completed'
                ? 'bg-emerald-500'
                : booking.status === 'Searching Driver'
                  ? 'bg-amber-500 animate-pulse'
                  : booking.status === 'Cancelled' || booking.status === 'Rejected'
                    ? 'bg-rose-500'
                    : 'bg-emerald-600'
                }`}
            />
            {booking.status}
          </span>
        </div>
      </div>

      {/* Grid: Main Information */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Booking Overview Card */}
          <div className={`card-white p-5 space-y-4 ${cardShadowClass}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center border border-emerald-100 shrink-0">
                  <CalendarCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-xs uppercase tracking-wider text-slate-900">
                    Booking Overview
                  </h3>
                  <p className="text-[11px] text-slate-500 font-medium">
                    Created on {booking.timeline.created}
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/80 px-2.5 py-0.5 rounded-full">
                {booking.bookingType} Service
              </span>
            </div>

            {/* Even 4-Column Details Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                {
                  label: 'Service Type',
                  value: `${booking.bookingType} Driver`,
                  icon: Sparkles,
                  iconBg: 'bg-emerald-100/80 text-emerald-700',
                },
                {
                  label: 'Booking Date',
                  value: booking.bookingDate,
                  icon: Calendar,
                  iconBg: 'bg-emerald-100/80 text-emerald-700',
                },
                {
                  label: 'Start Time',
                  value: booking.bookingTime,
                  icon: Clock,
                  iconBg: 'bg-sky-100/80 text-sky-700',
                  mono: true,
                },
                {
                  label: 'Duration',
                  value: `${booking.durationHours} Hours Base`,
                  icon: Gauge,
                  iconBg: 'bg-indigo-100/80 text-indigo-700',
                },
              ].map((item) => {
                const ItemIcon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="bg-slate-50/90 p-3 rounded-xl border border-slate-200/80 flex flex-col justify-between gap-1.5 min-w-0"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${item.iconBg}`}
                      >
                        <ItemIcon className="w-3 h-3" />
                      </span>
                      <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 truncate">
                        {item.label}
                      </span>
                    </div>
                    <span
                      className={`font-bold text-slate-900 text-xs leading-snug truncate ${item.mono ? 'font-mono' : ''
                        }`}
                      title={String(item.value)}
                    >
                      {item.value}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Customer & Vehicle Info Cards (Even side-by-side grid) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
            {/* Customer Information Card */}
            <div className={`card-white p-5 space-y-4 flex flex-col justify-between ${cardShadowClass}`}>
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center border border-blue-100 shrink-0">
                      <User className="w-4 h-4" />
                    </div>
                    <h4 className="font-bold text-xs uppercase tracking-wider text-slate-900">
                      Customer Profile
                    </h4>
                  </div>
                  <span className="text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200/80 px-2.5 py-0.5 rounded-full">
                    Passenger
                  </span>
                </div>

                {/* Customer Identity Row */}
                <div className="flex items-center justify-between gap-3 pt-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={booking.customerAvatar}
                      alt={booking.customerName}
                      className="w-11 h-11 rounded-full object-cover ring-2 ring-slate-100 shadow-2xs shrink-0"
                    />
                    <div className="min-w-0">
                      <h5 className="font-bold text-slate-900 text-sm truncate">{booking.customerName}</h5>
                      <span className="text-xs text-slate-500 font-medium block">Verified Customer</span>
                    </div>
                  </div>

                  <Link
                    href={booking.customerId ? `/admin/customers/${booking.customerId}` : (booking.userId ? `/admin/customers/${booking.userId}` : '/admin/customers')}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-primary hover:bg-primary-hover rounded-lg flex items-center gap-1.5 shadow-2xs transition-all shrink-0 cursor-pointer"
                    title="View Customer Profile"
                  >
                    <span>Profile</span>
                    <ExternalLink className="w-3.5 h-3.5 text-white" />
                  </Link>
                </div>
              </div>

              {/* Even Details Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-1 min-w-0">
                  <span className="text-xs font-semibold text-slate-600 block">Phone</span>
                  <a
                    href={booking.customerPhone ? `tel:${booking.customerPhone}` : undefined}
                    className="text-xs font-bold text-slate-900 hover:text-emerald-700 flex items-center gap-1.5 truncate"
                  >
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{booking.customerPhone || '—'}</span>
                  </a>
                </div>

                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-1 min-w-0">
                  <span className="text-xs font-semibold text-slate-600 block">Email</span>
                  <a
                    href={booking.customerEmail ? `mailto:${booking.customerEmail}` : undefined}
                    className="text-xs font-bold text-slate-900 hover:text-emerald-700 flex items-center gap-1.5 truncate"
                    title={booking.customerEmail}
                  >
                    <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{booking.customerEmail || '—'}</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Vehicle Information Card */}
            <div className={`card-white p-5 space-y-4 flex flex-col justify-between ${cardShadowClass}`}>
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center border border-indigo-100 shrink-0">
                      <Car className="w-4 h-4" />
                    </div>
                    <h4 className="font-bold text-xs uppercase tracking-wider text-slate-900">
                      Customer's Vehicle
                    </h4>
                  </div>
                  <span className="text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200/80 px-2.5 py-0.5 rounded-full">
                    {booking.vehicleInfo.type || 'Vehicle'}
                  </span>
                </div>

                {/* Vehicle Model & Plate Row */}
                <div className="flex items-center justify-between gap-3 pt-3">
                  <div className="min-w-0">
                    <h5 className="font-bold text-slate-900 text-sm truncate">
                      {booking.vehicleInfo.model || 'Unknown Model'}
                    </h5>
                    <span className="text-xs text-slate-500 font-medium block">
                      Customer Owned Car
                    </span>
                  </div>
                  <span className="font-mono font-bold text-xs bg-slate-100 border border-slate-200 px-2.5 py-1.5 rounded-md text-slate-800 shrink-0">
                    {booking.vehicleInfo.plateNumber || 'N/A'}
                  </span>
                </div>
              </div>

              {/* Even Details Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-1 min-w-0">
                  <span className="text-xs font-semibold text-slate-600 block">Body Type</span>
                  <span className="text-xs font-bold text-slate-900 block truncate">
                    {booking.vehicleInfo.type || '—'}
                  </span>
                </div>

                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-1 min-w-0">
                  <span className="text-xs font-semibold text-slate-600 block">Fuel / Trans</span>
                  <span className="text-xs font-bold text-slate-900 block truncate" title={`${booking.vehicleInfo.fuelType || '—'} • ${booking.vehicleInfo.transmission || '—'}`}>
                    {booking.vehicleInfo.fuelType || '—'} • {booking.vehicleInfo.transmission || '—'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Pickup & Destination Location Card */}
          <div className={`card-white p-5 space-y-4 ${cardShadowClass}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center border border-emerald-100 shrink-0">
                  <Navigation className="w-4 h-4 text-emerald-700" />
                </div>
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-900">
                  Trip Route & Locations
                </h4>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${booking.stopovers && booking.stopovers.length > 0
                    ? 'bg-amber-50 text-amber-800 border-amber-200/80'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200/80'
                    }`}
                >
                  {booking.stopovers && booking.stopovers.length > 0
                    ? `${booking.stopovers.length} Stopover${booking.stopovers.length > 1 ? 's' : ''}`
                    : 'Direct Route'}
                </span>
                {booking.pickupLocation && booking.destinationLocation && (
                  <button
                    type="button"
                    onClick={() => {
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
                            : s.address,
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
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-primary hover:bg-primary-hover text-white shadow-2xs transition-colors cursor-pointer"
                    title="View Full Route on Map"
                  >
                    <Navigation className="w-3 h-3" />
                    <span>View Route</span>
                  </button>
                )}
              </div>
            </div>

            <div className="relative pl-6 space-y-4 pt-1 before:absolute before:left-2.5 before:top-4 before:bottom-4 before:w-0.5 before:bg-gradient-to-b before:from-emerald-500 before:via-amber-400 before:to-rose-500">
              {/* Pickup Location */}
              <div className="relative">
                <div className="absolute -left-6 top-1.5 w-5 h-5 rounded-full bg-emerald-100 border-2 border-emerald-600 flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-700" />
                </div>
                <div
                  onClick={() => {
                    if (!booking.pickupLocation) return;
                    const hasCoords = booking.pickupCoordinates && booking.pickupCoordinates.length >= 2;
                    const lat = hasCoords ? booking.pickupCoordinates![1] : undefined;
                    const lng = hasCoords ? booking.pickupCoordinates![0] : undefined;
                    setSelectedMapLocation({
                      mode: 'place',
                      title: 'Pickup Location',
                      address: booking.pickupLocation,
                      points: [
                        {
                          label: 'P',
                          title: 'Pickup Location',
                          address: booking.pickupLocation,
                          lat,
                          lng,
                          type: 'pickup',
                        },
                      ],
                      type: 'pickup',
                    });
                  }}
                  className={`bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 space-y-1 ${booking.pickupLocation ? 'cursor-pointer hover:border-emerald-300 hover:bg-emerald-50/30 transition-all group' : ''}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700 block">
                      Pickup Location
                    </span>
                    {booking.pickupLocation && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-white border border-slate-200 text-emerald-700 group-hover:bg-primary group-hover:text-white group-hover:border-primary transition-colors">
                        <MapPin className="w-3 h-3" />
                        <span>Map</span>
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-slate-900 leading-snug">
                    {booking.pickupLocation || 'Not specified'}
                  </p>
                </div>
              </div>

              {/* Intermediate Stopovers */}
              {booking.stopovers &&
                booking.stopovers.length > 0 &&
                booking.stopovers.map((stop, idx) => {
                  const hasCoords = stop.coordinates && stop.coordinates.length >= 2;
                  return (
                    <div key={idx} className="relative">
                      <div className="absolute -left-6 top-1.5 w-5 h-5 rounded-full bg-amber-100 border-2 border-amber-500 flex items-center justify-center">
                        <span className="text-[9px] font-bold text-amber-800">{idx + 1}</span>
                      </div>
                      <div
                        onClick={() => {
                          if (!stop.address && !hasCoords) return;
                          const addr = stop.address || `${stop.coordinates![1]}, ${stop.coordinates![0]}`;
                          const lat = hasCoords ? stop.coordinates![1] : undefined;
                          const lng = hasCoords ? stop.coordinates![0] : undefined;
                          setSelectedMapLocation({
                            mode: 'place',
                            title: `Stopover ${idx + 1}`,
                            address: addr,
                            points: [
                              {
                                label: String(idx + 1),
                                title: `Stopover ${idx + 1}`,
                                address: addr,
                                lat,
                                lng,
                                type: 'stopover',
                              },
                            ],
                            type: 'stopover',
                          });
                        }}
                        className="bg-amber-50/40 p-3.5 rounded-xl border border-amber-200/80 space-y-1 cursor-pointer hover:border-amber-400 transition-all group"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold uppercase tracking-wider text-amber-700 block">
                            Stopover {idx + 1}
                          </span>
                          <div className="flex items-center gap-2">
                            {hasCoords && (
                              <span className="text-[10.5px] font-mono text-slate-500">
                                {stop.coordinates![1]?.toFixed(4)}, {stop.coordinates![0]?.toFixed(4)}
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-white border border-amber-200 text-amber-800 group-hover:bg-primary group-hover:text-white group-hover:border-primary transition-colors">
                              <MapPin className="w-3 h-3" />
                              <span>Map</span>
                            </span>
                          </div>
                        </div>
                        <p className="text-sm font-semibold text-slate-900 leading-snug">
                          {stop.address}
                        </p>
                      </div>
                    </div>
                  );
                })}

              {/* Destination Location */}
              <div className="relative">
                <div className="absolute -left-6 top-1.5 w-5 h-5 rounded-full bg-rose-100 border-2 border-rose-600 flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-rose-700" />
                </div>
                <div
                  onClick={() => {
                    if (!booking.destinationLocation) return;
                    const hasCoords = booking.destinationCoordinates && booking.destinationCoordinates.length >= 2;
                    const lat = hasCoords ? booking.destinationCoordinates![1] : undefined;
                    const lng = hasCoords ? booking.destinationCoordinates![0] : undefined;
                    setSelectedMapLocation({
                      mode: 'place',
                      title: 'Destination Location',
                      address: booking.destinationLocation,
                      points: [
                        {
                          label: 'D',
                          title: 'Destination Location',
                          address: booking.destinationLocation,
                          lat,
                          lng,
                          type: 'destination',
                        },
                      ],
                      type: 'destination',
                    });
                  }}
                  className={`bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 space-y-1 ${booking.destinationLocation ? 'cursor-pointer hover:border-rose-300 hover:bg-rose-50/20 transition-all group' : ''}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-rose-700 block">
                      Destination Location
                    </span>
                    {booking.destinationLocation && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-white border border-slate-200 text-rose-700 group-hover:bg-primary group-hover:text-white group-hover:border-primary transition-colors">
                        <MapPin className="w-3 h-3" />
                        <span>Map</span>
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-slate-900 leading-snug">
                    {booking.destinationLocation || 'Not specified'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Handover & Safety Verification Photos Card */}
          <div className={`card-white p-5 space-y-4 ${cardShadowClass}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center border border-emerald-100 shrink-0">
                  <Camera className="w-4 h-4 text-emerald-700" />
                </div>
                <div>
                  <h4 className="font-bold text-xs uppercase tracking-wider text-slate-900">
                    Handover & Milestone Photos
                  </h4>
                  <p className="text-[11px] text-slate-500 font-medium">
                    Driver verified with customer & vehicle at trip start and completion
                  </p>
                </div>
              </div>

              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${booking.endTripPhoto
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200/80'
                  : booking.startTripPhoto
                    ? 'bg-sky-50 text-sky-800 border-sky-200/80'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                  }`}
              >
                {booking.endTripPhoto
                  ? 'Both Milestones Verified ✓'
                  : booking.startTripPhoto
                    ? 'Start Handover Verified'
                    : 'Pending Trip Start'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Trip Start Photo */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 flex flex-col justify-between space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    <span className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                      Trip Start Handover
                    </span>
                  </div>
                  {booking.startTripPhoto ? (
                    <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100/80 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      Verified
                    </span>
                  ) : (
                    <div></div>
                  )}
                </div>

                {booking.startTripPhoto ? (
                  <div className="relative aspect-4/3 rounded-xl overflow-hidden border border-slate-200/90 bg-slate-100 shadow-2xs group">
                    <img
                      src={booking.startTripPhoto}
                      alt="Trip Start with Customer & Vehicle"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200 cursor-pointer"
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
                      className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer"
                    >
                      <span className="px-3 py-1.5 text-xs font-semibold bg-white/95 text-slate-900 rounded-lg shadow-sm flex items-center gap-1.5">
                        <Eye className="w-3.5 h-3.5" />
                        Zoom Photo
                      </span>
                    </div>
                    <span className="absolute bottom-2 left-2 px-2 py-0.5 text-[10.5px] font-semibold bg-black/70 text-white rounded-md backdrop-blur-xs flex items-center gap-1">
                      <Camera className="w-3 h-3 text-emerald-400" />
                      Customer + Vehicle
                    </span>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-white px-3.5 py-3 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                      <Camera className="w-4 h-4 text-slate-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-700">Start Photo Pending</p>
                      <p className="text-[11px] text-slate-500">
                        Captured with customer & vehicle at trip start.
                      </p>
                    </div>
                  </div>
                )}

                <div className="bg-white p-2.5 rounded-lg border border-slate-200/70 text-xs flex items-center justify-between">
                  <span className="text-slate-500 font-medium text-[11px]">Capture Timestamp:</span>
                  <span className="font-bold text-slate-900 font-mono text-xs">
                    {booking.startTripPhotoTime || booking.timeline.started || (booking.status === 'Service Started' || booking.status === 'Completed' ? booking.bookingTime : 'Pending')}
                  </span>
                </div>
              </div>

              {/* Trip Completion Photo */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 flex flex-col justify-between space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                    <span className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                      Trip Completion Return
                    </span>
                  </div>
                  {/* {booking.endTripPhoto ? (
                    <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100/80 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      Verified
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold text-slate-600 bg-slate-200/80 border border-slate-300 px-2 py-0.5 rounded-full">
                      {booking.status === 'Completed' ? 'Pending Upload' : 'Upon Completion'}
                    </span>
                  )} */}
                </div>

                {booking.endTripPhoto ? (
                  <div className="relative aspect-4/3 rounded-xl overflow-hidden border border-slate-200/90 bg-slate-100 shadow-2xs group">
                    <img
                      src={booking.endTripPhoto}
                      alt="Trip Completion with Customer & Vehicle"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200 cursor-pointer"
                      onClick={() =>
                        setSelectedPhoto({
                          url: booking.endTripPhoto!,
                          title: 'Trip Completion Return Photo',
                          description: `Driver return with customer (${booking.customerName}) and vehicle (${booking.vehicleInfo.model})`,
                          time: booking.endTripPhotoTime || booking.timeline.completed || 'Trip End',
                        })
                      }
                    />
                    <div
                      onClick={() =>
                        setSelectedPhoto({
                          url: booking.endTripPhoto!,
                          title: 'Trip Completion Return Photo',
                          description: `Driver return with customer (${booking.customerName}) and vehicle (${booking.vehicleInfo.model})`,
                          time: booking.endTripPhotoTime || booking.timeline.completed || 'Trip End',
                        })
                      }
                      className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer"
                    >
                      <span className="px-3 py-1.5 text-xs font-semibold bg-white/95 text-slate-900 rounded-lg shadow-sm flex items-center gap-1.5">
                        <Eye className="w-3.5 h-3.5" />
                        Zoom Photo
                      </span>
                    </div>
                    <span className="absolute bottom-2 left-2 px-2 py-0.5 text-[10.5px] font-semibold bg-black/70 text-white rounded-md backdrop-blur-xs flex items-center gap-1">
                      <Camera className="w-3 h-3 text-sky-400" />
                      Customer & Car Return
                    </span>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-white px-3.5 py-3 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                      <Camera className="w-4 h-4 text-slate-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-700">Completion Photo Pending</p>
                      <p className="text-[11px] text-slate-500">
                        Captured with customer & vehicle on completion.
                      </p>
                    </div>
                  </div>
                )}

                <div className="bg-white p-2.5 rounded-lg border border-slate-200/70 text-xs flex items-center justify-between">
                  <span className="text-slate-500 font-medium text-[11px]">Capture Timestamp:</span>
                  <span className="font-bold text-slate-900 font-mono text-xs">
                    {booking.endTripPhotoTime || booking.timeline.completed || (booking.status === 'Completed' ? 'Completed' : 'Pending Completion')}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Vehicle Inspection Evidence Card */}
          {/* <div className="card-white p-5 space-y-4 shadow-2xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-800 flex items-center justify-center border border-teal-100 shrink-0">
                  <ShieldCheck className="w-4 h-4 text-teal-700" />
                </div>
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-900">
                  Pre & Post Trip Vehicle Inspection
                </h4>
              </div>
              <span className="text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/80 px-2.5 py-0.5 rounded-full">
                Inspected
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-800 uppercase tracking-wide">
                    Pre-Trip Baseline
                  </span>
                  <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100/80 border border-emerald-200 px-2 py-0.5 rounded-full">
                    Customer Verified ✓
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200/70">
                    <span className="text-xs font-semibold text-slate-500 block">Odometer</span>
                    <span className="font-bold text-slate-900 text-xs">24,150 km</span>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200/70">
                    <span className="text-xs font-semibold text-slate-500 block">Fuel Level</span>
                    <span className="font-bold text-emerald-700 text-xs">85% Full</span>
                  </div>
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-sky-800 uppercase tracking-wide">
                    Post-Trip Return
                  </span>
                  <span className="text-[10px] font-bold text-sky-800 bg-sky-100/80 border border-sky-200 px-2 py-0.5 rounded-full">
                    Completed Clean ✓
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200/70">
                    <span className="text-xs font-semibold text-slate-500 block">Odometer</span>
                    <span className="font-bold text-slate-900 text-xs">24,215 km (+65km)</span>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200/70">
                    <span className="text-xs font-semibold text-slate-500 block">Fuel Level</span>
                    <span className="font-bold text-sky-700 text-xs">70% Left</span>
                  </div>
                </div>
              </div>
            </div>
          </div> */}

          {/* Rejected Drivers History Card */}
          {booking.rejectedDrivers && booking.rejectedDrivers.length > 0 && (
            <div className={`card-white p-5 space-y-4 border-rose-200/90 ${cardShadowClass}`}>
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-md bg-rose-100 text-rose-600 flex items-center justify-center">
                    <UserX className="w-3.5 h-3.5" />
                  </div>
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                    Rejected Drivers List
                  </h4>
                </div>
                <span className="text-[10.5px] font-bold text-rose-700 bg-rose-50 border border-rose-200/80 px-2.5 py-0.5 rounded-full">
                  {booking.rejectedDrivers.length} Rejected
                </span>
              </div>

              <div className="space-y-3">
                {booking.rejectedDrivers.map((rej, idx) => {
                  const driverObj = getDriverInfo(rej.driverId, rej.driver);
                  const driverName =
                    driverObj?.name ||
                    [driverObj?.firstName, driverObj?.lastName].filter(Boolean).join(' ') ||
                    `Driver (${rej.driverId?.slice(-6) || 'N/A'})`;
                  const driverPhone = driverObj?.phone;
                  const driverAvatar =
                    driverObj?.avatar ||
                    driverObj?.profilePicture ||
                    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80';
                  const driverCode = driverObj?.driverId || rej.driverId;
                  const rejectFormattedTime = rej.rejectTime
                    ? new Date(rej.rejectTime).toLocaleString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                    : 'Time not recorded';

                  return (
                    <div
                      key={rej._id || idx}
                      className="p-3.5 bg-slate-50/80 hover:bg-slate-50 border border-slate-200/80 rounded-xl transition-all space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={driverAvatar}
                            alt={driverName}
                            className="w-10 h-10 rounded-full object-cover ring-2 ring-rose-200 shrink-0"
                          />
                          <div>
                            <div className="flex items-center gap-2">
                              <h5 className="font-bold text-slate-900 text-xs sm:text-sm">{driverName}</h5>
                              {driverCode && (
                                <span className="text-[10px] font-mono font-semibold text-slate-500 bg-white border border-slate-200 px-1.5 py-0.2 rounded">
                                  {driverCode.length > 12 ? driverCode.slice(-6) : driverCode}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2.5 text-[11px] text-slate-500 mt-0.5">
                              {driverPhone && (
                                <span className="flex items-center gap-1 font-medium text-slate-600">
                                  <Phone className="w-3 h-3 text-slate-400" /> {driverPhone}
                                </span>
                              )}
                              {driverObj?.rating !== undefined && (
                                <span className="text-amber-600 font-bold">
                                  ⭐ {driverObj.rating}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {rej.driverId && (
                          <Link
                            href={`/admin/drivers/${rej.driverId}`}
                            className="px-2.5 py-1 text-[11px] font-bold text-white bg-primary hover:bg-primary-hover rounded-lg flex items-center gap-1 shadow-2xs transition-all shrink-0 cursor-pointer"
                            title="View Driver Profile"
                          >
                            <span>Profile</span>
                            <ExternalLink className="w-3 h-3 text-white" />
                          </Link>
                        )}
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-200/60 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold uppercase text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded">
                            Declined
                          </span>
                          <span className="font-semibold text-slate-800 text-[11.5px]">
                            {rej.reason || 'Driver declined the ride'}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 text-[10.5px] text-slate-500 font-medium">
                          <Clock className="w-3 h-3 text-slate-400" />
                          <span>{rejectFormattedTime}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Booking Timeline */}
          <div className={`card-white p-5 space-y-4 ${cardShadowClass}`}>
            <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
              <Clock className="w-4 h-4 text-primary" /> Service Lifecycle Timeline
            </h4>
            <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
              {timelineSteps.map((step, idx) => (
                <div key={idx} className="relative flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className={`absolute -left-6 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${step.done
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-400 border border-slate-300'
                        }`}
                    >
                      {step.done ? '✓' : idx + 1}
                    </span>
                    <span className={`font-bold ${step.done ? 'text-slate-900' : 'text-slate-400'}`}>
                      {step.label}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {step.timestamp || 'Pending...'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Driver & Pricing Breakdown */}
        <div className="space-y-6">
          {/* Assigned Driver Card */}
          <div className={`card-white p-5 space-y-4 ${cardShadowClass}`}>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center border border-emerald-100 shrink-0">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" />
                </div>
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-900">
                  Assigned Driver
                </h4>
              </div>
              <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${booking.driverName ? 'bg-emerald-50 text-emerald-800 border-emerald-200/80' : 'bg-amber-50 text-amber-800 border-amber-200/80'}`}>
                {booking.driverName ? 'Assigned' : 'Unassigned'}
              </span>
            </div>

            {booking.driverName ? (
              <div className="space-y-3.5">
                <div className="flex items-center gap-3">
                  <img
                    src={booking.driverAvatar}
                    alt={booking.driverName}
                    className="w-12 h-12 rounded-full object-cover ring-2 ring-emerald-500/20 shadow-2xs shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <h5 className="font-bold text-slate-900 text-sm truncate">{booking.driverName}</h5>
                      <span className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded-md shrink-0">
                        ★ {booking.driverRating || '4.9'}
                      </span>
                    </div>
                    <a
                      href={booking.driverPhone ? `tel:${booking.driverPhone}` : undefined}
                      className="text-xs text-slate-600 hover:text-emerald-700 font-medium flex items-center gap-1.5 mt-0.5 truncate"
                    >
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span>{booking.driverPhone || 'No phone'}</span>
                    </a>
                  </div>
                </div>

                <Link
                  href={booking.driverId ? `/admin/drivers/${booking.driverId}` : '/admin/drivers'}
                  className="w-full py-2 bg-[#023526] hover:bg-[#034834] text-white rounded-lg font-semibold text-xs transition-colors block text-center shadow-2xs"
                >
                  View Full Driver Profile
                </Link>
              </div>
            ) : (
              <div
                className={`p-4 rounded-xl text-center space-y-2.5 border ${isBookingRejected
                  ? 'bg-rose-50/70 border-rose-200'
                  : 'bg-amber-50/70 border-amber-200'
                  }`}
              >
                <p
                  className={`text-xs font-semibold ${isBookingRejected ? 'text-rose-800' : 'text-amber-800'}`}
                >
                  {isBookingRejected
                    ? 'Ride was declined by driver. No driver assigned.'
                    : 'No driver assigned yet.'}
                </p>
                <button
                  onClick={() => setActiveTab('driver-requests')}
                  className="px-3.5 py-1.5 bg-[#023526] hover:bg-[#034834] text-white text-xs font-semibold rounded-lg shadow-2xs cursor-pointer transition-colors"
                >
                  Go to Dispatch Center
                </button>
              </div>
            )}
          </div>

          {/* Pricing & Revenue Split Breakdown */}
          <div className={`card-white p-5 space-y-4 ${cardShadowClass}`}>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center border border-emerald-100 shrink-0">
                  <Receipt className="w-4 h-4 text-emerald-700" />
                </div>
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-900">
                  Pricing & Payout Split
                </h4>
              </div>
              <span className="text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/80 px-2.5 py-0.5 rounded-full">
                Paid In Full
              </span>
            </div>

            {/* Total Fare Elevated Callout */}
            <div className="bg-emerald-50/80 border border-emerald-200/80 rounded-xl p-4 flex items-center justify-between shadow-2xs">
              <div>
                <span className="text-xs font-semibold text-emerald-800 block">Total Customer Paid</span>
                <span className="text-[11px] text-emerald-700 font-medium">All taxes & fees included</span>
              </div>
              <span className="text-xl font-bold text-emerald-950 font-mono">
                ₹{booking.pricing.totalCustomerAmount.toLocaleString('en-IN')}
              </span>
            </div>

            {/* Split Details: Driver Payout vs Platform Margin */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600">Driver Payout</span>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100/80 px-1.5 py-0.2 rounded">80%</span>
                </div>
                <span className="text-sm font-bold text-emerald-900 block font-mono">
                  ₹{booking.pricing.driverEarnings.toLocaleString('en-IN')}
                </span>
              </div>

              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600">Platform Margin</span>
                  <span className="text-[10px] font-bold text-indigo-700 bg-indigo-100/80 px-1.5 py-0.2 rounded">20%</span>
                </div>
                <span className="text-sm font-bold text-indigo-900 block font-mono">
                  ₹{booking.pricing.platformCommission.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Itemized Fare Lines */}
            <div className="space-y-3 text-xs border-t border-slate-100 pt-3 text-slate-600">
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Base Fare ({booking.bookingType}):</span>
                <span className="font-semibold text-slate-900">₹{booking.pricing.baseAmount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Duration Charge ({booking.durationHours}h):</span>
                <span className="font-semibold text-slate-900">₹{booking.pricing.durationCharge}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Vehicle Type Charge:</span>
                <span className="font-semibold text-slate-900">₹{booking.pricing.typeCharge}</span>
              </div>
              {booking.pricing.discount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Promo Discount:</span>
                  <span>-₹{booking.pricing.discount}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">GST Tax (18%):</span>
                <span className="font-semibold text-slate-900">₹{booking.pricing.tax}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Google Maps Location / Route Modal */}
      {selectedMapLocation && (() => {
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
            embedSrc = `https://www.google.com/maps/embed/v1/directions?key=${encodeURIComponent(mapsApiKey)}&origin=${encodeURIComponent(selectedMapLocation.origin)}&destination=${encodeURIComponent(selectedMapLocation.destination)}${waypointsParam ? `&waypoints=${encodeURIComponent(waypointsParam)}` : ''}&mode=driving`;
          } else {
            embedSrc = `https://maps.google.com/maps?saddr=${encodeURIComponent(selectedMapLocation.origin)}&daddr=${encodeURIComponent(selectedMapLocation.destination)}&output=embed`;
          }
          externalUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(selectedMapLocation.origin)}&destination=${encodeURIComponent(selectedMapLocation.destination)}${waypointsParam ? `&waypoints=${encodeURIComponent(waypointsParam)}` : ''}&travelmode=driving`;
        } else {
          embedSrc = mapsApiKey
            ? `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(mapsApiKey)}&q=${encodeURIComponent(mapQuery)}`
            : `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&output=embed`;
          externalUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;
        }

        return (
          <div
            onClick={() => setSelectedMapLocation(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-150"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl flex flex-col border border-slate-200 overflow-hidden max-h-[90vh]"
            >
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center border shrink-0 ${
                      selectedMapLocation.type === 'pickup'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : selectedMapLocation.type === 'stopover'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : selectedMapLocation.type === 'route'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}
                  >
                    {isRoute ? <Navigation className="w-4 h-4" /> : <MapPin className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-sm text-slate-900">{selectedMapLocation.title}</h3>
                      {isRoute && selectedMapLocation.waypoints && selectedMapLocation.waypoints.length > 0 && (
                        <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                          {selectedMapLocation.waypoints.length} Stopover{selectedMapLocation.waypoints.length > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 truncate">{selectedMapLocation.address}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedMapLocation(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="w-full h-[440px] bg-slate-100 relative">
                <GoogleRouteMap
                  mode={selectedMapLocation.mode}
                  points={selectedMapLocation.points}
                  fallbackEmbedSrc={embedSrc}
                />
              </div>

              <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-xs">
                {isRoute ? (
                  <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-700">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                      Pickup
                    </span>
                    {selectedMapLocation.waypoints && selectedMapLocation.waypoints.length > 0 && (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
                        Stopover{selectedMapLocation.waypoints.length > 1 ? 's' : ''}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
                      Destination
                    </span>
                  </div>
                ) : (
                  <span className="font-medium text-slate-600 truncate max-w-md">
                    {selectedMapLocation.address}
                  </span>
                )}
                <a
                  href={externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary hover:bg-primary-hover text-white font-semibold transition-colors shrink-0"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl flex flex-col border border-slate-200 overflow-hidden max-h-[92vh]">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-emerald-700" />
                <h3 className="font-bold text-sm text-slate-900">{selectedPhoto.title}</h3>
              </div>
              <button
                onClick={() => setSelectedPhoto(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 bg-slate-900 flex items-center justify-center overflow-hidden">
              <img
                src={selectedPhoto.url}
                alt={selectedPhoto.title}
                className="max-h-[60vh] w-auto max-w-full rounded-lg object-contain shadow-md"
              />
            </div>
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
              <span className="font-medium text-slate-600">{selectedPhoto.description}</span>
              {selectedPhoto.time && (
                <span className="font-bold text-slate-900 font-mono">{selectedPhoto.time}</span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

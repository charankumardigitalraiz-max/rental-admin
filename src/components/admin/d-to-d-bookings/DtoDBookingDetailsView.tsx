'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useDtoDBookingStore } from '@/store/useDtoDBookingStore';
import { useToast } from '@/context/ToastContext';
import Modal from '@/components/ui/Modal';
import GoogleRouteMap, { MapLocationPoint } from '@/components/admin/common/GoogleRouteMap';
import { SmartAvatar } from '@/components/ui/SmartAvatar';
import {
  ArrowLeft,
  MapPin,
  Clock,
  CheckCircle2,
  Phone,
  Mail,
  Loader2,
  XCircle,
  UserPlus,
  RefreshCw,
  AlertCircle,
  Navigation,
  ArrowRight,
  Play,
  Key,
  ExternalLink,
  X,
  FileText,
} from 'lucide-react';

interface DtoDBookingDetailsViewProps {
  bookingId: string;
}

const getStatusBadgeClasses = (status: string) => {
  switch (status) {
    case 'trip_completed':
      return { label: 'Completed', className: 'bg-[#10b981]/10 text-[#10b981]' };
    case 'trip_started':
      return { label: 'Trip In-Progress', className: 'bg-[#3b82f6]/10 text-[#2563eb]' };
    case 'driver_assigned':
      return { label: 'Driver Assigned', className: 'bg-[#023526]/10 text-[#023526]' };
    case 'driver_arriving':
    case 'driver_arrived':
      return { label: 'Arrived at Pickup', className: 'bg-[#8b5cf6]/10 text-[#7c3aed]' };
    case 'cancelled':
      return { label: 'Cancelled', className: 'bg-[#ef4444]/10 text-[#dc2626]' };
    case 'pending':
    default:
      return { label: 'Searching Driver', className: 'bg-[#f59e0b]/10 text-[#d97706]' };
  }
};

export default function DtoDBookingDetailsView({ bookingId }: DtoDBookingDetailsViewProps) {
  const router = useRouter();
  const { toast } = useToast();

  const {
    selectedBooking,
    availableDrivers,
    isLoading,
    isSubmitting,
    fetchBookingById,
    fetchAvailableDrivers,
    assignDriverToBooking,
    updateBookingStatus,
    cancelBooking,
  } = useDtoDBookingStore();

  // Modals
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [selectedDriverId, setSelectedDriverId] = useState('');
  const [assignNotes, setAssignNotes] = useState('');

  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('Source driver requested trip cancellation');

  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [statusNotes, setStatusNotes] = useState('');

  const [selectedMapLocation, setSelectedMapLocation] = useState<{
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
    if (bookingId) {
      fetchBookingById(bookingId);
    }
  }, [bookingId, fetchBookingById]);

  useEffect(() => {
    fetchAvailableDrivers();
  }, [fetchAvailableDrivers]);

  const booking = selectedBooking;

  const formatCurrency = (amount: number = 0) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDriverId) {
      toast.error('Select Driver', 'Please select a driver from the list.');
      return;
    }

    const res = await assignDriverToBooking(bookingId, selectedDriverId, assignNotes);
    if (res.success) {
      toast.success('Driver Assigned', res.message || 'Driver assigned successfully.');
      setIsAssignModalOpen(false);
      setSelectedDriverId('');
      setAssignNotes('');
      fetchBookingById(bookingId);
    } else {
      toast.error('Assignment Failed', res.error || 'Failed to assign driver.');
    }
  };

  const handleCancelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await cancelBooking(bookingId, cancelReason);
    if (res.success) {
      toast.success('Booking Cancelled', 'The D-to-D booking has been cancelled.');
      setIsCancelModalOpen(false);
      setCancelReason('Source driver requested trip cancellation');
      fetchBookingById(bookingId);
    } else {
      toast.error('Cancellation Failed', res.error || 'Failed to cancel booking.');
    }
  };

  const handleStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStatus) return;

    const res = await updateBookingStatus(bookingId, newStatus, statusNotes);
    if (res.success) {
      toast.success('Status Updated', res.message || 'Booking status updated.');
      setIsStatusModalOpen(false);
      setNewStatus('');
      setStatusNotes('');
      fetchBookingById(bookingId);
    } else {
      toast.error('Update Failed', res.error || 'Failed to update status.');
    }
  };

  const handleQuickStatusChange = async (targetStatus: string, confirmationMsg: string) => {
    const res = await updateBookingStatus(
      bookingId,
      targetStatus,
      `Admin progressed lifecycle to ${targetStatus}`
    );
    if (res.success) {
      toast.success('Lifecycle Updated', confirmationMsg);
      fetchBookingById(bookingId);
    } else {
      toast.error('Update Failed', res.error || 'Failed to update status.');
    }
  };

  const formatDateTime = (dateStr?: string | null) => {
    if (!dateStr) return null;
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return null;
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  const getTripDuration = () => {
    if (!booking?.tripStartedAt || !booking?.tripCompletedAt) return null;
    const start = new Date(booking.tripStartedAt).getTime();
    const end = new Date(booking.tripCompletedAt).getTime();
    const diffMs = end - start;
    if (diffMs <= 0) return '0 mins';
    const mins = Math.floor(diffMs / 60000);
    const hours = Math.floor(mins / 60);
    const remainingMins = mins % 60;
    if (hours === 0) return `${mins} mins`;
    return `${hours} hr ${remainingMins} mins`;
  };

  if (isLoading && !booking) {
    return (
      <div className="card-white p-12 text-center max-w-lg mx-auto my-12 space-y-3">
        <Loader2 className="w-6 h-6 animate-spin text-[#023526] mx-auto" />
        <p className="text-sm font-medium text-[#374151]">Loading D-to-D booking details...</p>
        <p className="text-xs text-[#6b7280]">Fetching drivers, route, and zero-fee pricing</p>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="card-white p-10 text-center max-w-lg mx-auto my-12 space-y-4">
        <div className="w-11 h-11 rounded-full bg-[#ef4444]/10 text-[#dc2626] mx-auto flex items-center justify-center">
          <AlertCircle className="w-5 h-5" />
        </div>
        <h3 className="text-base font-semibold text-[#111827]">D-to-D Booking Not Found</h3>
        <p className="text-sm text-[#6b7280]">
          Could not find booking record <span className="font-medium text-[#111827]">{bookingId}</span>.
        </p>
        <button
          onClick={() => router.push('/admin/d-to-d-bookings')}
          className="px-4 py-2 bg-[#023526] text-white text-sm font-medium rounded-lg hover:bg-[#034834] transition-colors cursor-pointer"
        >
          Back to D-to-D Bookings
        </button>
      </div>
    );
  }

  const getCurrentStatusTime = () => {
    switch (booking.status) {
      case 'trip_completed':
        return booking.tripCompletedAt ? formatDateTime(booking.tripCompletedAt) : null;
      case 'trip_started':
        return booking.tripStartedAt ? formatDateTime(booking.tripStartedAt) : null;
      case 'driver_arrived':
      case 'driver_arriving':
        return booking.driverArrivedAt ? formatDateTime(booking.driverArrivedAt) : null;
      case 'driver_assigned':
        return booking.driverAssignedAt ? formatDateTime(booking.driverAssignedAt) : null;
      case 'cancelled':
        return booking.cancelledAt ? formatDateTime(booking.cancelledAt) : null;
      case 'pending':
      default:
        return booking.createdAt ? formatDateTime(booking.createdAt) : null;
    }
  };

  const statusMeta = getStatusBadgeClasses(booking.status);
  const currentStatusTime = getCurrentStatusTime();

  const isTripActive = booking.status !== 'cancelled' && booking.status !== 'trip_completed';
  const isPending = booking.status === 'pending';
  const isAssigned = booking.status === 'driver_assigned';
  const isArrived = booking.status === 'driver_arrived' || booking.status === 'driver_arriving';
  const isStarted = booking.status === 'trip_started';
  const isCompleted = booking.status === 'trip_completed';
  const isCancelled = booking.status === 'cancelled';

  const stepperSteps = [
    {
      stepNum: 1,
      title: 'Request Created',
      detail: 'Source Driver',
      time: formatDateTime(booking.createdAt) || 'Logged',
      done: !isCancelled,
      active: isPending && !isCancelled,
    },
    {
      stepNum: 2,
      title: 'Driver Assigned',
      detail: booking.driver?.name || 'Searching...',
      time: booking.driverAssignedAt
        ? formatDateTime(booking.driverAssignedAt)
        : booking.driver || isAssigned || isArrived || isStarted || isCompleted
          ? formatDateTime(booking.createdAt) || 'Assigned'
          : isPending
            ? 'Pending Match'
            : 'Unassigned',
      done: isArrived || isStarted || isCompleted,
      active: isAssigned,
    },
    {
      stepNum: 3,
      title: 'Driver Arrived',
      detail: 'Pickup Location',
      time: booking.driverArrivedAt
        ? formatDateTime(booking.driverArrivedAt)
        : isArrived || isStarted || isCompleted
          ? booking.tripStartedAt
            ? formatDateTime(booking.tripStartedAt)
            : 'Arrived'
          : 'Upcoming',
      done: isStarted || isCompleted,
      active: isArrived,
    },
    {
      stepNum: 4,
      title: 'Ride Started',
      detail: booking.startOtp ? `OTP: ${booking.startOtp}` : 'Trip In-Transit',
      time: booking.tripStartedAt
        ? formatDateTime(booking.tripStartedAt)
        : isStarted
          ? 'In-Transit'
          : 'Pending Start',
      done: isCompleted,
      active: isStarted,
    },
    {
      stepNum: 5,
      title: 'Ride Completed',
      detail: '100% Driver Fare',
      time: booking.tripCompletedAt
        ? formatDateTime(booking.tripCompletedAt)
        : isCompleted
          ? 'Fulfilled'
          : 'Awaiting End',
      done: isCompleted,
      active: false,
    },
  ];

  const timelineSteps = [
    {
      label: 'Peer Request Created',
      time: formatDateTime(booking.createdAt),
      subtext: 'Created by Source Driver',
      done: true,
      isCancelled: false,
    },
    {
      label: 'Driver Assigned',
      time: booking.driverAssignedAt
        ? formatDateTime(booking.driverAssignedAt)
        : booking.driver || isAssigned || isArrived || isStarted || isCompleted
          ? formatDateTime(booking.createdAt)
          : null,
      subtext: booking.driver
        ? `${booking.driver.name} (${booking.driver.phone || 'Approved Driver'})`
        : isPending
          ? 'Searching eligible drivers'
          : 'Pending assignment',
      done: Boolean(booking.driver || isAssigned || isArrived || isStarted || isCompleted),
      isCancelled: false,
    },
    {
      label: 'Driver Arrived at Pickup',
      time: booking.driverArrivedAt
        ? formatDateTime(booking.driverArrivedAt)
        : isArrived || isStarted || isCompleted
          ? booking.tripStartedAt
            ? formatDateTime(booking.tripStartedAt)
            : 'Arrived at Pickup'
          : null,
      subtext: isArrived
        ? 'Driver waiting at pickup'
        : isStarted || isCompleted
          ? 'Reached pickup location'
          : 'En-route to pickup',
      done: isArrived || isStarted || isCompleted,
      isCancelled: false,
    },
    {
      label: 'Trip Started (In-Transit)',
      time: booking.tripStartedAt ? formatDateTime(booking.tripStartedAt) : null,
      subtext: isStarted
        ? booking.startOtp
          ? `In-transit · OTP: ${booking.startOtp}`
          : 'Trip in-progress'
        : isCompleted
          ? 'Trip started and completed'
          : 'Pending trip start',
      done: isStarted || isCompleted,
      isCancelled: false,
    },
    {
      label: 'Ride Completed & Settled',
      time: booking.tripCompletedAt ? formatDateTime(booking.tripCompletedAt) : null,
      subtext: isCompleted
        ? `Fulfilled (0% Commission)${getTripDuration() ? ` · ${getTripDuration()}` : ''}`
        : 'Awaiting fulfillment',
      done: isCompleted,
      isCancelled: false,
    },
    ...(isCancelled
      ? [
          {
            label: 'Ride Cancelled',
            time: booking.cancelledAt
              ? formatDateTime(booking.cancelledAt)
              : formatDateTime(booking.createdAt),
            subtext:
              booking.cancellationReason ||
              (booking.cancelledBy ? `Cancelled by ${booking.cancelledBy}` : 'Ride cancelled'),
            done: true,
            isCancelled: true,
          },
        ]
      : []),
  ];

  const openFullRoute = () => {
    const pickupHasCoords = booking.pickupCoordinates && booking.pickupCoordinates.length >= 2;
    const dropHasCoords = booking.dropCoordinates && booking.dropCoordinates.length >= 2;
    const originPoint = pickupHasCoords
      ? `${booking.pickupCoordinates![1]},${booking.pickupCoordinates![0]}`
      : booking.pickupLocation;
    const destinationPoint = dropHasCoords
      ? `${booking.dropCoordinates![1]},${booking.dropCoordinates![0]}`
      : booking.dropLocation;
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
        title: 'Drop Location',
        address: booking.dropLocation,
        lat: dropHasCoords ? booking.dropCoordinates![1] : undefined,
        lng: dropHasCoords ? booking.dropCoordinates![0] : undefined,
        type: 'destination',
      },
    ];

    setSelectedMapLocation({
      mode: 'route',
      title: 'Full Trip Route',
      address: `${booking.pickupLocation} → ${booking.dropLocation}`,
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
    <div className="space-y-6 pb-12">
      {/* Unboxed Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={() => router.push('/admin/d-to-d-bookings')}
            className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#e5e7eb] bg-white text-[#4b5563] hover:bg-[#f9fafb] hover:text-[#111827] transition-colors cursor-pointer"
            title="Back"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-lg font-medium tracking-tight text-[#111827]">
                {booking.bookingNumber}
              </h1>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusMeta.className}`}
              >
                {statusMeta.label}
              </span>
              <span className="inline-flex items-center rounded-full bg-[#10b981]/10 px-2.5 py-0.5 text-xs font-medium text-[#065f46]">
                0% Commission
              </span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6b7280]">
              <span className="capitalize">{booking.serviceType}</span>
              {booking.tripType && <span>· {booking.tripType.replace('_', ' ')}</span>}
              {(booking.durationHours || booking.durationDays) && (
                <span>
                  ·{' '}
                  {booking.durationHours
                    ? `${booking.durationHours} Hours`
                    : `${booking.durationDays} Day${(booking.durationDays || 1) > 1 ? 's' : ''}`}
                </span>
              )}
              {currentStatusTime && <span>· {currentStatusTime}</span>}
              {booking.linkedBooking?.bookingId && (
                <Link
                  href={`/admin/driver-bookings/${booking.driverBookingId || booking.linkedBooking.bookingId}`}
                  className="inline-flex items-center gap-1 text-[#023526] font-medium hover:underline"
                  title="View original customer booking"
                >
                  <span>· From {booking.linkedBooking.bookingId}</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fetchBookingById(bookingId)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#e5e7eb] bg-white text-[#4b5563] hover:bg-[#f9fafb] hover:text-[#111827] transition-colors cursor-pointer"
            title="Refresh Details"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-[#023526]' : ''}`} />
          </button>

          {booking.pickupLocation && booking.dropLocation && (
            <button
              type="button"
              onClick={openFullRoute}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white px-3.5 py-2 text-sm font-medium text-[#374151] hover:bg-[#f9fafb] transition-colors cursor-pointer"
            >
              <Navigation className="h-4 w-4 text-[#6b7280]" />
              <span>View Route</span>
            </button>
          )}

          {isPending && (
            <button
              type="button"
              onClick={() => {
                setSelectedDriverId('');
                setIsAssignModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#023526] px-3.5 py-2 text-sm font-medium text-white hover:bg-[#034834] transition-colors cursor-pointer"
            >
              <UserPlus className="h-4 w-4" />
              <span>Assign Driver</span>
            </button>
          )}

          {isAssigned && (
            <button
              type="button"
              onClick={() =>
                handleQuickStatusChange(
                  'driver_arrived',
                  'Driver marked as arrived at pickup location.'
                )
              }
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#023526] px-3.5 py-2 text-sm font-medium text-white hover:bg-[#034834] transition-colors cursor-pointer disabled:opacity-50"
            >
              <MapPin className="h-4 w-4" />
              <span>Mark Arrived</span>
            </button>
          )}

          {isArrived && (
            <button
              type="button"
              onClick={() =>
                handleQuickStatusChange('trip_started', 'Ride started! Trip is now in-transit.')
              }
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#023526] px-3.5 py-2 text-sm font-medium text-white hover:bg-[#034834] transition-colors cursor-pointer disabled:opacity-50"
            >
              <Play className="h-4 w-4" />
              <span>Start Ride</span>
            </button>
          )}

          {isStarted && (
            <button
              type="button"
              onClick={() =>
                handleQuickStatusChange(
                  'trip_completed',
                  'Ride marked as completed! 100% fare settled to driver.'
                )
              }
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#023526] px-3.5 py-2 text-sm font-medium text-white hover:bg-[#034834] transition-colors cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Complete Ride</span>
            </button>
          )}
        </div>
      </div>

      {/* 5-Step Ride Lifecycle Progress Card */}
      <div className="card-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[#e5e7eb] bg-white">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-[#111827]">Ride Lifecycle</h2>
              {booking.startOtp && (isStarted || isArrived || isAssigned) && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#f59e0b]/10 px-2.5 py-0.5 text-xs font-medium text-[#b45309]">
                  <Key className="w-3 h-3" />
                  <span>Start OTP: {booking.startOtp}</span>
                </span>
              )}
            </div>
            <p className="text-xs text-[#6b7280] mt-0.5">
              {isPending &&
                `Waiting for driver assignment since ${formatDateTime(booking.createdAt) || 'request creation'}.`}
              {isAssigned &&
                `Driver ${booking.driver?.name || 'Assigned'} matched${booking.driverAssignedAt ? ` at ${formatDateTime(booking.driverAssignedAt)}` : ''}. Waiting for arrival at pickup.`}
              {isArrived &&
                `Driver arrived at pickup${booking.driverArrivedAt ? ` at ${formatDateTime(booking.driverArrivedAt)}` : ''}. Ready to start ride.`}
              {isStarted &&
                `Ride is currently in-transit${booking.tripStartedAt ? ` since ${formatDateTime(booking.tripStartedAt)}` : ''}.`}
              {isCompleted &&
                `Ride completed${booking.tripCompletedAt ? ` on ${formatDateTime(booking.tripCompletedAt)}` : ''}${getTripDuration() ? ` (${getTripDuration()})` : ''}. 100% fare settled.`}
              {isCancelled &&
                `Ride cancelled${booking.cancelledAt ? ` on ${formatDateTime(booking.cancelledAt)}` : ''}${booking.cancellationReason ? `: ${booking.cancellationReason}` : ''}.`}
            </p>
          </div>

          {isTripActive && (
            <div className="flex items-center gap-2">
              {(isAssigned || isArrived) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDriverId(booking.driverId || '');
                    setIsAssignModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white px-3 py-1.5 text-xs font-medium text-[#374151] hover:bg-[#f3f4f6] transition-colors cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Reassign</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsCancelModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#ef4444]/10 px-3 py-1.5 text-xs font-medium text-[#dc2626] hover:bg-[#ef4444]/20 transition-colors cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </button>
            </div>
          )}
        </div>

        <div className="p-5">
          <div className="relative">
            <div className="hidden sm:block absolute top-3.5 left-[10%] right-[10%] h-px bg-[#e5e7eb]" />
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 sm:gap-2">
              {stepperSteps.map((s) => (
                <div
                  key={s.stepNum}
                  className={`relative flex sm:flex-col items-start sm:items-center sm:text-center gap-3 sm:gap-1.5 ${
                    isCancelled && !s.done ? 'opacity-50' : ''
                  }`}
                >
                  <div
                    className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${
                      s.done
                        ? 'bg-[#023526] text-white'
                        : s.active
                          ? 'bg-white border-2 border-[#023526] text-[#023526] ring-4 ring-[#023526]/10'
                          : 'bg-[#f3f4f6] text-[#9ca3af]'
                    }`}
                  >
                    {s.done ? '✓' : s.stepNum}
                  </div>

                  <div className="min-w-0 space-y-0.5">
                    <h5
                      className={`text-xs font-semibold leading-tight ${
                        s.active
                          ? 'text-[#023526]'
                          : s.done
                            ? 'text-[#111827]'
                            : 'text-[#6b7280]'
                      }`}
                    >
                      {s.title}
                    </h5>
                    <p className="text-[11px] text-[#6b7280] truncate max-w-[160px] sm:mx-auto">
                      {s.detail}
                    </p>
                    <p className="text-[11px] text-[#9ca3af] truncate">{s.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {isCancelled && (
            <div className="mt-4 rounded-xl bg-[#ef4444]/5 border border-[#ef4444]/20 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#dc2626]">
              <div className="flex items-center gap-2">
                <XCircle className="w-4 h-4 shrink-0" />
                <span>
                  <span className="font-semibold">Ride Cancelled</span>
                  <span className="ml-1.5 text-[#b91c1c]">
                    {booking.cancellationReason || `Cancelled by ${booking.cancelledBy || 'admin'}`}
                  </span>
                </span>
              </div>
              {booking.cancelledAt && (
                <span className="inline-flex items-center gap-1 text-[#b91c1c] shrink-0">
                  <Clock className="w-3 h-3" />
                  <span>{formatDateTime(booking.cancelledAt)}</span>
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Main 3-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns */}
        <div className="lg:col-span-2 space-y-6">
          {/* Driver-to-Driver Hand-Off Card */}
          <div className="card-white overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5e7eb] bg-white">
              <h2 className="text-base font-semibold text-[#111827]">Driver-to-Driver Match</h2>
              <span className="inline-flex items-center rounded-full bg-[#023526]/10 px-2.5 py-0.5 text-xs font-medium text-[#023526]">
                Peer Fleet
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#e5e7eb]">
              {/* Source Driver */}
              <div className="p-5 space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center rounded-full bg-[#10b981]/10 px-2.5 py-0.5 text-xs font-medium text-[#065f46]">
                    Source Driver
                  </span>
                  <span className="text-xs text-[#6b7280]">Initiator</span>
                </div>

                <div className="flex items-center gap-3">
                  <SmartAvatar
                    name={booking.sourceDriver?.name || 'Peer Driver'}
                    src={booking.sourceDriver?.avatar}
                    gradient="emerald"
                    size="md"
                    fallback="D"
                    className="h-11 w-11"
                  />
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-semibold text-[#111827] truncate">
                      {booking.sourceDriver?.name || 'Peer Driver'}
                    </p>
                    {booking.sourceDriver?.phone ? (
                      <a
                        href={`tel:${booking.sourceDriver.phone}`}
                        className="text-xs text-[#4b5563] hover:text-[#023526] flex items-center gap-1.5"
                      >
                        <Phone className="w-3.5 h-3.5 text-[#9ca3af] shrink-0" />
                        <span>{booking.sourceDriver.phone}</span>
                      </a>
                    ) : (
                      <p className="text-xs text-[#9ca3af]">No phone</p>
                    )}
                    {booking.sourceDriver?.email && (
                      <a
                        href={`mailto:${booking.sourceDriver.email}`}
                        className="text-xs text-[#4b5563] hover:text-[#023526] flex items-center gap-1.5 truncate"
                      >
                        <Mail className="w-3.5 h-3.5 text-[#9ca3af] shrink-0" />
                        <span className="truncate">{booking.sourceDriver.email}</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* Fulfilling Driver */}
              <div className="p-5 space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center rounded-full bg-[#3b82f6]/10 px-2.5 py-0.5 text-xs font-medium text-[#2563eb]">
                    Fulfilling Driver
                  </span>
                  <span className="text-xs text-[#6b7280]">Assigned</span>
                </div>

                {booking.driver ? (
                  <div className="flex items-center gap-3">
                    <SmartAvatar
                      name={booking.driver.name}
                      src={booking.driver.avatar}
                      gradient="indigo"
                      size="md"
                      fallback="D"
                      className="h-11 w-11"
                    />
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-semibold text-[#111827] truncate">
                        {booking.driver.name}
                      </p>
                      {booking.driver.phone ? (
                        <a
                          href={`tel:${booking.driver.phone}`}
                          className="text-xs text-[#4b5563] hover:text-[#023526] flex items-center gap-1.5"
                        >
                          <Phone className="w-3.5 h-3.5 text-[#9ca3af] shrink-0" />
                          <span>{booking.driver.phone}</span>
                        </a>
                      ) : (
                        <p className="text-xs text-[#9ca3af]">No phone</p>
                      )}
                      {booking.driver.email && (
                        <a
                          href={`mailto:${booking.driver.email}`}
                          className="text-xs text-[#4b5563] hover:text-[#023526] flex items-center gap-1.5 truncate"
                        >
                          <Mail className="w-3.5 h-3.5 text-[#9ca3af] shrink-0" />
                          <span className="truncate">{booking.driver.email}</span>
                        </a>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-[#f59e0b]/5 border border-[#f59e0b]/20 px-4 py-3">
                    <span className="text-sm font-medium text-[#b45309]">Unassigned</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDriverId('');
                        setIsAssignModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#023526] hover:bg-[#034834] rounded-lg transition-colors cursor-pointer shrink-0"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Assign Driver</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Route & Vehicle Specifications Card */}
          <div className="card-white overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5e7eb] bg-white">
              <h2 className="text-base font-semibold text-[#111827]">Route & Vehicle</h2>
              {booking.stopovers && booking.stopovers.length > 0 ? (
                <span className="inline-flex items-center rounded-full bg-[#f59e0b]/10 px-2.5 py-0.5 text-xs font-medium text-[#d97706]">
                  {booking.stopovers.length} Stopover{booking.stopovers.length > 1 ? 's' : ''}
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full bg-[#10b981]/10 px-2.5 py-0.5 text-xs font-medium text-[#10b981]">
                  Direct Route
                </span>
              )}
            </div>

            {/* Route list */}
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

              {/* Drop */}
              <div className="flex items-start justify-between gap-4 px-5 py-4">
                <div className="flex items-start gap-3 min-w-0">
                  <span className="mt-1 h-2.5 w-2.5 rounded-full bg-[#ef4444] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#6b7280]">Drop Location</p>
                    <p className="mt-0.5 text-sm font-medium text-[#111827] leading-snug">
                      {booking.dropLocation || 'As requested by passenger'}
                    </p>
                  </div>
                </div>
                {booking.dropLocation && (
                  <button
                    type="button"
                    onClick={() =>
                      openPointMap(
                        'destination',
                        'D',
                        'Drop Location',
                        booking.dropLocation,
                        booking.dropCoordinates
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

            {/* Vehicle & Trip Specs Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-3 divide-y divide-x divide-[#e5e7eb] border-t border-[#e5e7eb] bg-white">
              <div className="px-5 py-3.5">
                <p className="text-xs text-[#6b7280]">Trip Type</p>
                <p className="mt-0.5 text-sm font-semibold text-[#111827] capitalize">
                  {booking.tripType ? booking.tripType.replace('_', ' ') : '—'}
                </p>
              </div>
              <div className="px-5 py-3.5">
                <p className="text-xs text-[#6b7280]">Duration</p>
                <p className="mt-0.5 text-sm font-semibold text-[#111827]">
                  {booking.durationHours
                    ? `${booking.durationHours} Hours`
                    : booking.durationDays
                      ? `${booking.durationDays} Day${booking.durationDays > 1 ? 's' : ''}`
                      : '—'}
                </p>
              </div>
              <div className="px-5 py-3.5">
                <p className="text-xs text-[#6b7280]">Vehicle Type</p>
                <p className="mt-0.5 text-sm font-semibold text-[#111827] capitalize">
                  {booking.vehicleInfo?.type || 'Sedan'}
                </p>
              </div>
              <div className="px-5 py-3.5">
                <p className="text-xs text-[#6b7280]">Transmission</p>
                <p className="mt-0.5 text-sm font-semibold text-[#111827] capitalize">
                  {booking.vehicleInfo?.transmission || 'Manual'}
                </p>
              </div>
              <div className="px-5 py-3.5">
                <p className="text-xs text-[#6b7280]">Plate Number</p>
                <p className="mt-0.5 text-sm font-semibold text-[#111827]">
                  {booking.vehicleInfo?.vehicleNumber || 'Unassigned'}
                </p>
              </div>
              <div className="px-5 py-3.5">
                <p className="text-xs text-[#6b7280]">Booking Mode</p>
                <p className="mt-0.5 text-sm font-semibold text-[#111827] capitalize">
                  {booking.bookingMode}
                </p>
              </div>
            </div>
          </div>

          {/* Notes & Logs Card (conditional) */}
          {(booking.adminNotes || booking.driverNotes || booking.cancellationReason) && (
            <div className="card-white overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5e7eb] bg-white">
                <h2 className="text-base font-semibold text-[#111827]">Notes & Booking Logs</h2>
                <FileText className="w-4 h-4 text-[#9ca3af]" />
              </div>
              <div className="p-5 space-y-3 text-sm">
                {booking.adminNotes && (
                  <div>
                    <p className="text-xs font-medium text-[#6b7280] mb-1">Admin Notes</p>
                    <p className="text-[#374151] bg-[#f9fafb] px-3.5 py-2.5 rounded-lg">
                      {booking.adminNotes}
                    </p>
                  </div>
                )}
                {booking.driverNotes && (
                  <div>
                    <p className="text-xs font-medium text-[#6b7280] mb-1">Driver Notes</p>
                    <p className="text-[#374151] bg-[#f9fafb] px-3.5 py-2.5 rounded-lg">
                      {booking.driverNotes}
                    </p>
                  </div>
                )}
                {booking.cancellationReason && (
                  <div>
                    <p className="text-xs font-medium text-[#dc2626] mb-1">Cancellation Reason</p>
                    <p className="text-[#b91c1c] bg-[#ef4444]/5 px-3.5 py-2.5 rounded-lg">
                      {booking.cancellationReason}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          {/* Fare & Financials Card */}
          <div className="card-white overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5e7eb] bg-white">
              <h2 className="text-base font-semibold text-[#111827]">Fare & Financials</h2>
              <span className="inline-flex items-center rounded-full bg-[#10b981]/10 px-2.5 py-0.5 text-xs font-medium text-[#065f46]">
                0% Fee
              </span>
            </div>

            <div className="px-5 py-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-[#4b5563]">Base Amount</span>
                <span className="font-medium text-[#111827]">
                  {formatCurrency(booking.pricing.totalAmount)}
                </span>
              </div>

              {booking.pricing.extraKmAmount > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#4b5563]">Extra KM Charges</span>
                  <span className="font-medium text-[#111827]">
                    {formatCurrency(booking.pricing.extraKmAmount)}
                  </span>
                </div>
              )}

              {booking.pricing.driverAllowance > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#4b5563]">Driver Allowance</span>
                  <span className="font-medium text-[#111827]">
                    {formatCurrency(booking.pricing.driverAllowance)}
                  </span>
                </div>
              )}

              <div className="flex justify-between">
                <span className="text-[#4b5563]">Driver Direct Fee</span>
                <span className="font-medium text-[#111827]">
                  {formatCurrency(booking.pricing.driverFee)}
                </span>
              </div>

              {booking.pricing.taxAmount > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#4b5563]">Tax / GST</span>
                  <span className="font-medium text-[#111827]">
                    {formatCurrency(booking.pricing.taxAmount)}
                  </span>
                </div>
              )}
            </div>

            {/* Highlighted Total Bar */}
            <div className="mx-5 mb-3 rounded-xl bg-[#023526] px-4 py-3.5 flex items-center justify-between text-white">
              <div>
                <p className="text-xs text-white/75">Total Amount</p>
                <p className="text-[11px] text-white/60 uppercase">{booking.paymentMethod}</p>
              </div>
              <span className="text-xl font-semibold">
                {formatCurrency(booking.pricing.totalAmount)}
              </span>
            </div>

            {/* Zero Commission Badge Card */}
            <div className="mx-5 mb-4 rounded-xl bg-[#10b981]/10 px-4 py-2.5 flex items-center justify-between text-xs">
              <span className="font-medium text-[#065f46]">Platform Commission</span>
              <span className="font-semibold text-[#065f46]">₹0 (0%)</span>
            </div>

            {/* Payment Status Row */}
            <div className="px-5 py-3 border-t border-[#e5e7eb] bg-white flex items-center justify-between text-xs">
              <span className="text-[#6b7280]">Payment Status</span>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-medium capitalize ${
                  booking.paymentStatus === 'paid'
                    ? 'bg-[#10b981]/10 text-[#065f46]'
                    : 'bg-[#f59e0b]/10 text-[#b45309]'
                }`}
              >
                {booking.paymentStatus}
              </span>
            </div>
          </div>

          {/* Quick Lifecycle Actions Card */}
          {isTripActive && (
            <div className="card-white overflow-hidden">
              <div className="px-5 py-4 border-b border-[#e5e7eb] bg-white">
                <h2 className="text-base font-semibold text-[#111827]">Lifecycle Actions</h2>
              </div>
              <div className="p-4 space-y-2">
                {isPending && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDriverId('');
                      setIsAssignModalOpen(true);
                    }}
                    className="w-full py-2 bg-[#023526] hover:bg-[#034834] text-white rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Assign Fulfilling Driver</span>
                  </button>
                )}

                {isAssigned && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        handleQuickStatusChange(
                          'driver_arrived',
                          'Driver marked as arrived at pickup location.'
                        )
                      }
                      disabled={isSubmitting}
                      className="w-full py-2 bg-[#023526] hover:bg-[#034834] text-white rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <MapPin className="w-4 h-4" />
                      <span>Mark Driver Arrived</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleQuickStatusChange('trip_started', 'Ride started! Trip is now in-transit.')
                      }
                      disabled={isSubmitting}
                      className="w-full py-2 border border-[#e5e7eb] bg-white hover:bg-[#f9fafb] text-[#374151] rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Play className="w-4 h-4" />
                      <span>Start Ride</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDriverId(booking.driverId || '');
                        setIsAssignModalOpen(true);
                      }}
                      className="w-full py-2 border border-[#e5e7eb] bg-white hover:bg-[#f9fafb] text-[#374151] rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>Reassign Driver</span>
                    </button>
                  </>
                )}

                {isArrived && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        handleQuickStatusChange('trip_started', 'Ride started! Trip is now in-transit.')
                      }
                      disabled={isSubmitting}
                      className="w-full py-2 bg-[#023526] hover:bg-[#034834] text-white rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Play className="w-4 h-4" />
                      <span>Start Ride</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDriverId(booking.driverId || '');
                        setIsAssignModalOpen(true);
                      }}
                      className="w-full py-2 border border-[#e5e7eb] bg-white hover:bg-[#f9fafb] text-[#374151] rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>Reassign Driver</span>
                    </button>
                  </>
                )}

                {isStarted && (
                  <button
                    type="button"
                    onClick={() =>
                      handleQuickStatusChange(
                        'trip_completed',
                        'Ride marked as completed! 100% fare settled to driver.'
                      )
                    }
                    disabled={isSubmitting}
                    className="w-full py-2 bg-[#023526] hover:bg-[#034834] text-white rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Complete Ride</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setNewStatus(booking.status);
                    setIsStatusModalOpen(true);
                  }}
                  className="w-full py-2 border border-[#e5e7eb] bg-white hover:bg-[#f9fafb] text-[#374151] rounded-lg text-sm font-medium transition-colors cursor-pointer"
                >
                  Override Status
                </button>

                <button
                  type="button"
                  onClick={() => setIsCancelModalOpen(true)}
                  className="w-full py-2 bg-[#ef4444]/10 hover:bg-[#ef4444]/20 text-[#dc2626] rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Cancel Booking</span>
                </button>
              </div>
            </div>
          )}

          {/* Timeline Card */}
          <div className="card-white overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5e7eb] bg-white">
              <h2 className="text-base font-semibold text-[#111827]">Timeline</h2>
              <Clock className="h-4 w-4 text-[#9ca3af]" />
            </div>
            <div className="p-5">
              <ol className="relative space-y-4 border-l border-[#e5e7eb] pl-5">
                {timelineSteps.map((step) => (
                  <li key={step.label} className="relative">
                    <span
                      className={`absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full ring-4 ring-white ${
                        step.isCancelled
                          ? 'bg-[#ef4444]'
                          : step.done
                            ? 'bg-[#023526]'
                            : 'bg-[#d1d5db]'
                      }`}
                    />
                    <p
                      className={`text-sm leading-none ${
                        step.isCancelled
                          ? 'font-medium text-[#dc2626]'
                          : step.done
                            ? 'font-medium text-[#111827]'
                            : 'text-[#9ca3af]'
                      }`}
                    >
                      {step.label}
                    </p>
                    <p className="mt-1 text-xs text-[#6b7280]">{step.time || 'Pending'}</p>
                    {step.subtext && (
                      <p className="mt-0.5 text-xs text-[#9ca3af] truncate">{step.subtext}</p>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>

      {/* Modal: Assign / Reassign Driver */}
      <Modal
        isOpen={isAssignModalOpen}
        onClose={() => setIsAssignModalOpen(false)}
        title={`Assign Driver to ${booking.bookingNumber}`}
        subtitle="Select an active approved driver from the fleet to fulfill this peer booking."
      >
        <form onSubmit={handleAssignSubmit} className="space-y-4 pt-2">
          <div>
            <label className="text-xs font-medium text-[#374151] block mb-1.5">
              Select Active Driver ({availableDrivers.length} Available)
            </label>
            <select
              value={selectedDriverId}
              onChange={(e) => setSelectedDriverId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#e5e7eb] rounded-lg focus:outline-none focus:border-[#023526]"
              required
            >
              <option value="">-- Choose Driver --</option>
              {availableDrivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} · {d.phone} ({d.dutyStatus}) - ★{d.rating}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-medium text-[#374151] block mb-1.5">
              Administrative Notes (Optional)
            </label>
            <textarea
              value={assignNotes}
              onChange={(e) => setAssignNotes(e.target.value)}
              rows={2}
              placeholder="e.g., Assigned per source driver's request."
              className="w-full px-3 py-2 text-sm bg-white border border-[#e5e7eb] rounded-lg focus:outline-none focus:border-[#023526]"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#e5e7eb]">
            <button
              type="button"
              onClick={() => setIsAssignModalOpen(false)}
              className="px-3.5 py-2 text-sm font-medium text-[#374151] hover:bg-[#f3f4f6] border border-[#e5e7eb] rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !selectedDriverId}
              className="px-4 py-2 text-sm font-medium text-white bg-[#023526] hover:bg-[#034834] rounded-lg transition-colors disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <UserPlus className="w-4 h-4" />
              )}
              <span>Confirm Assignment</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Cancel Booking */}
      <Modal
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        title={`Cancel Booking ${booking.bookingNumber}`}
        subtitle="Are you sure you want to cancel this peer booking?"
      >
        <form onSubmit={handleCancelSubmit} className="space-y-4 pt-2">
          <div>
            <label className="text-xs font-medium text-[#374151] block mb-1.5">
              Cancellation Reason
            </label>
            <select
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#e5e7eb] rounded-lg focus:outline-none focus:border-[#023526]"
            >
              <option value="Source driver requested trip cancellation">
                Source driver requested trip cancellation
              </option>
              <option value="Customer cancelled the ride">Customer cancelled the ride</option>
              <option value="No fulfilling driver available">No fulfilling driver available</option>
              <option value="Duplicate booking created">Duplicate booking created</option>
              <option value="Vehicle breakdown / emergency">Vehicle breakdown / emergency</option>
            </select>
          </div>

          <div className="p-3 bg-[#ef4444]/5 border border-[#ef4444]/20 rounded-lg text-xs text-[#dc2626] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>This action will cancel the ride dispatch. Both drivers will be notified.</span>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#e5e7eb]">
            <button
              type="button"
              onClick={() => setIsCancelModalOpen(false)}
              className="px-3.5 py-2 text-sm font-medium text-[#374151] hover:bg-[#f3f4f6] border border-[#e5e7eb] rounded-lg cursor-pointer"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-medium text-white bg-[#dc2626] hover:bg-[#b91c1c] rounded-lg transition-colors disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <XCircle className="w-4 h-4" />
              )}
              <span>Confirm Cancellation</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Update Status */}
      <Modal
        isOpen={isStatusModalOpen}
        onClose={() => setIsStatusModalOpen(false)}
        title={`Update Status: ${booking.bookingNumber}`}
        subtitle="Select a new status for this peer booking."
      >
        <form onSubmit={handleStatusSubmit} className="space-y-4 pt-2">
          <div>
            <label className="text-xs font-medium text-[#374151] block mb-1.5">
              Booking Status
            </label>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#e5e7eb] rounded-lg focus:outline-none focus:border-[#023526]"
            >
              <option value="pending">pending (Searching Driver)</option>
              <option value="driver_assigned">driver_assigned (Driver Assigned)</option>
              <option value="driver_arrived">driver_arrived (Driver at Pickup)</option>
              <option value="trip_started">trip_started (In-Progress)</option>
              <option value="trip_completed">trip_completed (Completed)</option>
              <option value="cancelled">cancelled (Cancelled)</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-medium text-[#374151] block mb-1.5">
              Status Change Notes (Optional)
            </label>
            <textarea
              value={statusNotes}
              onChange={(e) => setStatusNotes(e.target.value)}
              rows={2}
              placeholder="e.g., Driver completed ride manually."
              className="w-full px-3 py-2 text-sm bg-white border border-[#e5e7eb] rounded-lg focus:outline-none focus:border-[#023526]"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#e5e7eb]">
            <button
              type="button"
              onClick={() => setIsStatusModalOpen(false)}
              className="px-3.5 py-2 text-sm font-medium text-[#374151] hover:bg-[#f3f4f6] border border-[#e5e7eb] rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-medium text-white bg-[#023526] hover:bg-[#034834] rounded-lg transition-colors disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              <span>Save Status</span>
            </button>
          </div>
        </form>
      </Modal>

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
            embedSrc = mapsApiKey
              ? `https://www.google.com/maps/embed/v1/directions?key=${encodeURIComponent(
                  mapsApiKey
                )}&origin=${encodeURIComponent(
                  selectedMapLocation.origin
                )}&destination=${encodeURIComponent(selectedMapLocation.destination)}${
                  waypointsParam ? `&waypoints=${encodeURIComponent(waypointsParam)}` : ''
                }&mode=driving`
              : `https://maps.google.com/maps?saddr=${encodeURIComponent(
                  selectedMapLocation.origin
                )}&daddr=${encodeURIComponent(selectedMapLocation.destination)}&output=embed`;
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
                        Drop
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
    </div>
  );
}

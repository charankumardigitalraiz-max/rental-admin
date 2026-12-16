'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useDtoDBookingStore, DtoDBooking } from '@/store/useDtoDBookingStore';
import { useToast } from '@/context/ToastContext';
import Modal from '@/components/ui/Modal';
import GoogleRouteMap, { MapLocationPoint } from '@/components/admin/common/GoogleRouteMap';
import {
  ArrowLeft,
  CalendarCheck,
  User,
  Car,
  MapPin,
  Clock,
  CheckCircle2,
  Phone,
  Mail,
  Loader2,
  XCircle,
  Percent,
  UserPlus,
  RefreshCw,
  AlertCircle,
  ShieldCheck,
  CreditCard,
  FileText,
  Navigation,
  Compass,
  ArrowRight,
  Sparkles,
  Play,
  Key,
  Flag,
  Timer,
  Check,
  ExternalLink,
  X,
} from 'lucide-react';

interface DtoDBookingDetailsViewProps {
  bookingId: string;
}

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
    const res = await updateBookingStatus(bookingId, targetStatus, `Admin progressed lifecycle to ${targetStatus}`);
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
      <div className="card-white p-12 text-center text-slate-500 max-w-xl mx-auto my-12 space-y-3">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="w-7 h-7 animate-spin text-primary" />
          <p className="text-xs font-semibold text-slate-700">Loading Peer-to-Peer Booking Details...</p>
          <span className="text-[11px] text-slate-400">Fetching drivers, route, and zero-fee pricing</span>
        </div>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="card-white p-8 text-center text-slate-500 max-w-xl mx-auto my-12 space-y-4">
        <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 mx-auto flex items-center justify-center">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-slate-900">D-to-D Booking Not Found</h3>
        <p className="text-xs text-slate-500">
          We could not find booking record <code className="font-mono font-bold text-slate-700">{bookingId}</code>.
        </p>
        <button
          onClick={() => router.push('/admin/d-to-d-bookings')}
          className="px-4 py-2 bg-primary text-white text-xs font-semibold rounded-lg hover:bg-primary-hover transition-colors cursor-pointer"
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

  const renderStatusBadge = (status: string) => {
    const time = getCurrentStatusTime();
    let badge = null;

    switch (status) {
      case 'trip_completed':
        badge = (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Completed
          </span>
        );
        break;
      case 'trip_started':
        badge = (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
            <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
            Trip In-Progress
          </span>
        );
        break;
      case 'driver_assigned':
        badge = (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
            <span className="w-2 h-2 rounded-full bg-indigo-500" />
            Driver Assigned
          </span>
        );
        break;
      case 'driver_arriving':
      case 'driver_arrived':
        badge = (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">
            <span className="w-2 h-2 rounded-full bg-purple-500 animate-pulse" />
            Arrived at Pickup
          </span>
        );
        break;
      case 'cancelled':
        badge = (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
            <span className="w-2 h-2 rounded-full bg-rose-500" />
            Cancelled
          </span>
        );
        break;
      case 'pending':
      default:
        badge = (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
            Searching Driver
          </span>
        );
        break;
    }

    return (
      <div className="flex flex-col items-end">
        {badge}
        {time && (
          <span className="text-[10px] text-slate-500 font-mono font-medium mt-0.5 flex items-center gap-1">
            <Clock className="w-2.5 h-2.5 text-slate-400" />
            <span>{time}</span>
          </span>
        )}
      </div>
    );
  };

  const isTripActive = booking.status !== 'cancelled' && booking.status !== 'trip_completed';

  const isPending = booking.status === 'pending';
  const isAssigned = booking.status === 'driver_assigned';
  const isArrived = booking.status === 'driver_arrived' || booking.status === 'driver_arriving';
  const isStarted = booking.status === 'trip_started';
  const isCompleted = booking.status === 'trip_completed';
  const isCancelled = booking.status === 'cancelled';

  const timelineSteps = [
    {
      label: 'Peer Request Created',
      time: formatDateTime(booking.createdAt),
      subtext: 'Created by Source Driver',
      done: true,
      active: isPending,
    },
    {
      label: 'Driver Assigned',
      time: booking.driverAssignedAt
        ? formatDateTime(booking.driverAssignedAt)
        : (booking.driver || isAssigned || isArrived || isStarted || isCompleted)
          ? formatDateTime(booking.createdAt)
          : null,
      subtext: booking.driver
        ? `${booking.driver.name} (${booking.driver.phone || 'Approved Driver'})`
        : isPending
          ? 'Searching Eligible Drivers'
          : 'Pending Assignment',
      done: Boolean(booking.driver || isAssigned || isArrived || isStarted || isCompleted),
      active: isAssigned,
    },
    {
      label: 'Driver Arrived at Pickup',
      time: booking.driverArrivedAt
        ? formatDateTime(booking.driverArrivedAt)
        : (isArrived || isStarted || isCompleted)
          ? (booking.tripStartedAt ? formatDateTime(booking.tripStartedAt) : 'Arrived at Pickup')
          : null,
      subtext: isArrived
        ? 'Driver waiting at pickup'
        : (isStarted || isCompleted)
          ? 'Reached pickup location'
          : 'En-route to pickup',
      done: isArrived || isStarted || isCompleted,
      active: isArrived,
    },
    {
      label: 'Trip Started (In-Transit)',
      time: booking.tripStartedAt ? formatDateTime(booking.tripStartedAt) : null,
      subtext: isStarted
        ? (booking.startOtp ? `In-transit • OTP: ${booking.startOtp}` : 'Trip in-progress')
        : isCompleted
          ? 'Trip started and completed'
          : 'Pending trip start',
      done: isStarted || isCompleted,
      active: isStarted,
    },
    {
      label: 'Ride Completed & Settled',
      time: booking.tripCompletedAt ? formatDateTime(booking.tripCompletedAt) : null,
      subtext: isCompleted
        ? `Fulfilled (0% Commission)${getTripDuration() ? ` • Duration: ${getTripDuration()}` : ''}`
        : 'Awaiting fulfillment',
      done: isCompleted,
      active: isCompleted,
    },
    ...(isCancelled
      ? [
        {
          label: 'Ride Cancelled',
          time: booking.cancelledAt ? formatDateTime(booking.cancelledAt) : formatDateTime(booking.createdAt),
          subtext: booking.cancellationReason || (booking.cancelledBy ? `Cancelled by ${booking.cancelledBy}` : 'Ride cancelled'),
          done: true,
          active: true,
          isCancelled: true,
        },
      ]
      : []),
  ];

  return (
    <div className="space-y-4 pb-12 max-w-6xl mx-auto">
      {/* Top Header Card */}
      <div className="card-white p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push('/admin/d-to-d-bookings')}
            className="text-xs font-bold text-slate-700 hover:text-slate-900 flex items-center gap-2 bg-slate-50 hover:bg-slate-100 border border-slate-200/90 px-3 py-1.5 rounded-lg shadow-2xs transition-all cursor-pointer active:scale-98"
          >
            <ArrowLeft className="w-4 h-4 text-slate-500" />
            <span>Back</span>
          </button>
          <div className="h-6 w-px bg-slate-200" />
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight font-mono leading-none">
                {booking.bookingNumber}
              </h2>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-stone-100 text-stone-700 border border-stone-200">
                {booking.serviceType}
              </span>
              {booking.tripType && (
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-sky-50 text-sky-800 border border-sky-200">
                  {booking.tripType.replace('_', ' ')}
                </span>
              )}
              {(booking.durationHours || booking.durationDays) && (
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 tabular-nums">
                  {booking.durationHours
                    ? `${booking.durationHours} Hours`
                    : `${booking.durationDays} Day${(booking.durationDays || 1) > 1 ? 's' : ''}`}
                </span>
              )}
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                0% Commission
              </span>
              {booking.linkedBooking?.bookingId && (
                <Link
                  href={`/admin/driver-bookings/${booking.driverBookingId || booking.linkedBooking.bookingId}`}
                  className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 flex items-center gap-1 transition-colors"
                  title="View original customer booking"
                >
                  <span>From: {booking.linkedBooking.bookingId}</span>
                  <ArrowRight className="w-2.5 h-2.5" />
                </Link>
              )}
            </div>
            <span className="text-[11px] text-slate-500 font-medium mt-1 block">
              Driver-to-Driver Peer Booking Details
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {renderStatusBadge(booking.status)}

          <button
            onClick={() => fetchBookingById(bookingId)}
            className="p-1.5 border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-lg transition-all cursor-pointer"
            title="Refresh Details"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-primary' : ''}`} />
          </button>
        </div>
      </div>

      {/* Interactive Ride Lifecycle Progression Stepper & Controller */}
      <div className="card-white p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200/80 pb-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              {/* <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Live Dispatch Pipeline
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                0% Platform Fee
              </span> */}

            </div>
            <h3 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <span>Ride Lifecycle Stage:</span>
              {booking.startOtp && (isStarted || isArrived || isAssigned) && (
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1">
                  <Key className="w-2.5 h-2.5" />
                  <span>Start OTP: {booking.startOtp}</span>
                </span>
              )}
              {/* {renderStatusBadge(booking.status)} */}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {isPending && `Waiting for driver assignment since ${formatDateTime(booking.createdAt) || 'request creation'}. Choose an approved fleet driver to dispatch this peer request.`}
              {isAssigned && `Driver ${booking.driver?.name || 'Assigned'} matched${booking.driverAssignedAt ? ` at ${formatDateTime(booking.driverAssignedAt)}` : ''}! Waiting for driver to reach pickup location.`}
              {isArrived && `Driver arrived at pickup location${booking.driverArrivedAt ? ` at ${formatDateTime(booking.driverArrivedAt)}` : ''}! Ready to start ride.`}
              {isStarted && `Ride is currently in-transit${booking.tripStartedAt ? ` since ${formatDateTime(booking.tripStartedAt)}` : ''}. Facilitating direct dispatch.`}
              {isCompleted && `Ride successfully completed${booking.tripCompletedAt ? ` on ${formatDateTime(booking.tripCompletedAt)}` : ''}${getTripDuration() ? ` (Duration: ${getTripDuration()})` : ''}. 100% fare settled.`}
              {isCancelled && `Ride was cancelled${booking.cancelledAt ? ` on ${formatDateTime(booking.cancelledAt)}` : ''}${booking.cancellationReason ? `: ${booking.cancellationReason}` : ''}.`}
            </p>
          </div>

          {/* Lifecycle Action Triggers */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Primary Next-Step Action */}
            {isPending && (
              <button
                onClick={() => {
                  setSelectedDriverId('');
                  setIsAssignModalOpen(true);
                }}
                className="px-3.5 py-1.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-lg shadow-2xs inline-flex items-center gap-1.5 transition-all cursor-pointer active:scale-98"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Assign Driver</span>
              </button>
            )}

            {isAssigned && (
              <button
                onClick={() =>
                  handleQuickStatusChange(
                    'driver_arrived',
                    'Driver marked as arrived at pickup location.'
                  )
                }
                disabled={isSubmitting}
                className="px-3.5 py-1.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-lg shadow-2xs inline-flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 active:scale-98"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Mark Arrived</span>
              </button>
            )}

            {isArrived && (
              <button
                onClick={() =>
                  handleQuickStatusChange('trip_started', 'Ride started! Trip is now in-transit.')
                }
                disabled={isSubmitting}
                className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-2xs inline-flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 active:scale-98"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Start Ride</span>
              </button>
            )}

            {isStarted && (
              <button
                onClick={() =>
                  handleQuickStatusChange(
                    'trip_completed',
                    'Ride marked as completed! 100% fare settled to driver.'
                  )
                }
                disabled={isSubmitting}
                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-2xs inline-flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 active:scale-98"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Complete Ride</span>
              </button>
            )}

            {/* Secondary Admin Controls */}
            {isTripActive && (
              <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200">
                {(isAssigned || isArrived) && (
                  <button
                    onClick={() => {
                      setSelectedDriverId(booking.driverId || '');
                      setIsAssignModalOpen(true);
                    }}
                    className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-600 text-amber-800 hover:text-white border border-amber-200 hover:border-amber-600 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Reassign</span>
                  </button>
                )}

                {/* <button
                  onClick={() => {
                    setNewStatus(booking.status);
                    setIsStatusModalOpen(true);
                  }}
                  className="px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Override Status"
                >
                  <span>Override</span>
                </button> */}

                <button
                  onClick={() => setIsCancelModalOpen(true)}
                  className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 hover:border-rose-600 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-all cursor-pointer"
                  title="Cancel Ride"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Cancel</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 5-Step Visual Stepper Bar */}
        {(() => {
          const steps = [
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

          return (
            <div className="relative pt-2">
              {/* Horizontal connector line on desktop */}
              <div className="hidden sm:block absolute top-5.5 left-[10%] right-[10%] h-0.5 bg-slate-200" />

              <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 sm:gap-2">
                {steps.map((s) => (
                  <div
                    key={s.stepNum}
                    className={`relative flex sm:flex-col items-start sm:items-center sm:text-center gap-3 sm:gap-1.5 ${isCancelled && !s.done ? 'opacity-55' : ''
                      }`}
                  >
                    <div
                      className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-all ${s.done
                        ? 'bg-emerald-600 text-white shadow-2xs'
                        : s.active
                          ? 'bg-white border-2 border-emerald-600 text-emerald-700 ring-4 ring-emerald-50 shadow-2xs'
                          : 'bg-slate-100 border border-slate-300 text-slate-500'
                        }`}
                    >
                      {s.done ? '✓' : s.stepNum}
                    </div>

                    <div className="min-w-0 space-y-0.5">
                      <h5
                        className={`text-xs font-bold leading-tight ${s.active
                          ? 'text-emerald-800'
                          : s.done
                            ? 'text-slate-900'
                            : 'text-slate-600'
                          }`}
                      >
                        {s.title}
                      </h5>
                      <p className="text-[11px] font-medium text-slate-600 truncate max-w-[160px] sm:mx-auto">
                        {s.detail}
                      </p>
                      <p className="text-[10.5px] text-slate-500 font-mono truncate">
                        {s.time}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        {/* Cancellation Notice Banner if Cancelled */}
        {isCancelled && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 flex items-center justify-between text-xs text-rose-800">
            <div className="flex items-center gap-2">
              <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <div>
                <span className="font-bold">Ride Cancelled</span>
                <span className="text-rose-600 ml-1.5 font-normal">
                  {booking.cancellationReason || `Cancelled by ${booking.cancelledBy || 'admin'}`}
                </span>
              </div>
            </div>
            {booking.cancelledAt && (
              <span className="text-[10.5px] font-mono text-rose-700 font-bold flex items-center gap-1 shrink-0">
                <Clock className="w-3 h-3 text-rose-500" />
                <span>{formatDateTime(booking.cancelledAt)}</span>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Main Grid: 2 Columns Left + 1 Column Sidebar Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns */}
        <div className="lg:col-span-2 space-y-6">
          {/* 1. Both Drivers Card (Source vs Assigned) */}
          <div className="card-white overflow-hidden shadow-2xs">
            <div className="bg-primary px-4 py-2.5 flex items-center justify-between text-white">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-md bg-white/15 flex items-center justify-center text-white backdrop-blur-xs">
                  <User className="w-3.5 h-3.5" />
                </div>
                <h4 className="font-bold text-xs uppercase tracking-wider text-white">
                  Driver-to-Driver Hand-Off Match
                </h4>
              </div>
              <span className="text-[10px] font-bold bg-white/20 text-white px-2 py-0.5 rounded-full tracking-wide">
                Peer Fleet
              </span>
            </div>

            <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-6 divide-y md:divide-y-0 md:divide-x divide-slate-100">
              {/* Source Driver */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    Source Driver (Initiator)
                  </span>
                  <span className="text-[11px] text-slate-400">Created Request</span>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-800 border-2 border-emerald-200 flex items-center justify-center font-bold text-base shrink-0 overflow-hidden">
                    {booking.sourceDriver?.avatar ? (
                      <img src={booking.sourceDriver.avatar} alt="Source Driver" className="w-full h-full object-cover" />
                    ) : (
                      booking.sourceDriver?.name?.charAt(0).toUpperCase() || 'D'
                    )}
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <h5 className="text-xs font-bold text-slate-900 truncate">
                      {booking.sourceDriver?.name || 'Peer Driver'}
                    </h5>
                    {booking.sourceDriver?.phone ? (
                      <a
                        href={`tel:${booking.sourceDriver.phone}`}
                        className="text-[11.5px] font-medium text-slate-600 hover:text-emerald-700 hover:underline flex items-center gap-1.5 transition-colors"
                      >
                        <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>{booking.sourceDriver.phone}</span>
                      </a>
                    ) : (
                      <div className="text-[11.5px] text-slate-400 flex items-center gap-1.5">
                        <Phone className="w-3 h-3 text-slate-300 shrink-0" />
                        <span>No phone</span>
                      </div>
                    )}
                    {booking.sourceDriver?.email && (
                      <a
                        href={`mailto:${booking.sourceDriver.email}`}
                        className="text-[11px] font-medium text-slate-600 hover:text-emerald-700 hover:underline flex items-center gap-1.5 transition-colors truncate"
                      >
                        <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate">{booking.sourceDriver.email}</span>
                      </a>
                    )}
                  </div>
                </div>

                {/* <div className="bg-stone-50 rounded-xl p-3 border border-stone-200/80 text-xs flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Driver Rating:</span>
                  <span className="font-bold text-slate-800">★ {booking.sourceDriver?.rating || '5.0'}</span>
                </div> */}
              </div>

              {/* Fulfilling Driver */}
              <div className="space-y-2.5 pt-4 md:pt-0 md:pl-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                    Fulfilling Driver
                  </span>
                  <span className="text-[11px] font-medium text-slate-500">Assigned Driver</span>
                </div>

                {booking.driver ? (
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200 flex items-center justify-center font-semibold text-xs shrink-0 overflow-hidden">
                      {booking.driver?.avatar ? (
                        <img src={booking.driver.avatar} alt="Assigned Driver" className="w-full h-full object-cover" />
                      ) : (
                        booking.driver?.name?.charAt(0).toUpperCase() || 'D'
                      )}
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <h5 className="text-xs font-semibold text-slate-900 truncate">{booking.driver.name}</h5>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                        {booking.driver.phone ? (
                          <a
                            href={`tel:${booking.driver.phone}`}
                            className="text-xs font-medium text-slate-700 hover:text-emerald-700 hover:underline flex items-center gap-1 tabular-nums"
                          >
                            <Phone className="w-3 h-3 text-slate-500 shrink-0" />
                            <span>{booking.driver.phone}</span>
                          </a>
                        ) : (
                          <span className="text-xs text-slate-400">N/A</span>
                        )}
                        {booking.driver.email && (
                          <a
                            href={`mailto:${booking.driver.email}`}
                            className="text-xs font-medium text-slate-700 hover:text-emerald-700 hover:underline flex items-center gap-1 truncate"
                          >
                            <Mail className="w-3 h-3 text-slate-500 shrink-0" />
                            <span className="truncate">{booking.driver.email}</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3 bg-amber-50/70 border border-amber-200 rounded-lg px-3 py-2.5">
                    <span className="text-xs font-semibold text-amber-900">Unassigned</span>
                    <button
                      onClick={() => {
                        setSelectedDriverId('');
                        setIsAssignModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-emerald-800 bg-white hover:bg-emerald-50 border border-emerald-300 rounded-md shadow-2xs transition-colors cursor-pointer shrink-0"
                    >
                      <UserPlus className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Assign Driver</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 2. Route & Vehicle Information */}
          <div className="card-white overflow-hidden shadow-2xs">
            <div className="bg-primary px-4 py-2.5 flex items-center justify-between text-white">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-md bg-white/15 flex items-center justify-center text-white backdrop-blur-xs">
                  <Navigation className="w-3.5 h-3.5" />
                </div>
                <h4 className="font-bold text-xs uppercase tracking-wider text-white">
                  Route & Vehicle Specifications
                </h4>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold bg-white/20 text-white px-2 py-0.5 rounded-full tracking-wide">
                  Trip Route
                </span>
                {booking.pickupLocation && booking.dropLocation && (
                  <button
                    type="button"
                    onClick={() => {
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
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10.5px] font-bold bg-white text-primary hover:bg-emerald-50 shadow-2xs transition-colors cursor-pointer"
                    title="View Full Route on Map"
                  >
                    <Navigation className="w-3 h-3" />
                    <span>View Route</span>
                  </button>
                )}
              </div>
            </div>

            <div className="p-5 space-y-5">
              {/* Route Locations */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div
                  onClick={() => {
                    if (!booking.pickupLocation) return;
                    const hasCoords = booking.pickupCoordinates && booking.pickupCoordinates.length >= 2;
                    setSelectedMapLocation({
                      mode: 'place',
                      title: 'Pickup Location',
                      address: booking.pickupLocation,
                      points: [
                        {
                          label: 'P',
                          title: 'Pickup Location',
                          address: booking.pickupLocation,
                          lat: hasCoords ? booking.pickupCoordinates![1] : undefined,
                          lng: hasCoords ? booking.pickupCoordinates![0] : undefined,
                          type: 'pickup',
                        },
                      ],
                      type: 'pickup',
                    });
                  }}
                  className={`bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 space-y-1.5 ${booking.pickupLocation ? 'cursor-pointer hover:border-emerald-300 hover:bg-emerald-50/30 transition-all group' : ''}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-emerald-700 font-bold text-[10.5px] uppercase tracking-wider">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Pickup Location</span>
                    </div>
                    {booking.pickupLocation && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-white border border-slate-200 text-emerald-700 group-hover:bg-primary group-hover:text-white group-hover:border-primary transition-colors">
                        <MapPin className="w-3 h-3" />
                        <span>Map</span>
                      </span>
                    )}
                  </div>
                  <p className="text-[13px] font-semibold text-slate-900 leading-snug">
                    {booking.pickupLocation}
                  </p>
                </div>

                <div
                  onClick={() => {
                    if (!booking.dropLocation) return;
                    const hasCoords = booking.dropCoordinates && booking.dropCoordinates.length >= 2;
                    setSelectedMapLocation({
                      mode: 'place',
                      title: 'Drop Location',
                      address: booking.dropLocation,
                      points: [
                        {
                          label: 'D',
                          title: 'Drop Location',
                          address: booking.dropLocation,
                          lat: hasCoords ? booking.dropCoordinates![1] : undefined,
                          lng: hasCoords ? booking.dropCoordinates![0] : undefined,
                          type: 'destination',
                        },
                      ],
                      type: 'destination',
                    });
                  }}
                  className={`bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 space-y-1.5 ${booking.dropLocation ? 'cursor-pointer hover:border-rose-300 hover:bg-rose-50/20 transition-all group' : ''}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-rose-700 font-bold text-[10.5px] uppercase tracking-wider">
                      <MapPin className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                      <span>Drop Location</span>
                    </div>
                    {booking.dropLocation && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-white border border-slate-200 text-rose-700 group-hover:bg-primary group-hover:text-white group-hover:border-primary transition-colors">
                        <MapPin className="w-3 h-3" />
                        <span>Map</span>
                      </span>
                    )}
                  </div>
                  <p className="text-[13px] font-semibold text-slate-900 leading-snug">
                    {booking.dropLocation || 'As requested by passenger'}
                  </p>
                </div>
              </div>

              {booking.stopovers && booking.stopovers.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {booking.stopovers.map((stop, idx) => {
                    const hasCoords = stop.coordinates && stop.coordinates.length >= 2;
                    return (
                      <div
                        key={idx}
                        onClick={() => {
                          const addr = stop.address || (hasCoords ? `${stop.coordinates![1]}, ${stop.coordinates![0]}` : `Stopover ${idx + 1}`);
                          setSelectedMapLocation({
                            mode: 'place',
                            title: `Stopover ${idx + 1}`,
                            address: addr,
                            points: [
                              {
                                label: String(idx + 1),
                                title: `Stopover ${idx + 1}`,
                                address: addr,
                                lat: hasCoords ? stop.coordinates![1] : undefined,
                                lng: hasCoords ? stop.coordinates![0] : undefined,
                                type: 'stopover',
                              },
                            ],
                            type: 'stopover',
                          });
                        }}
                        className="bg-amber-50/50 p-3 rounded-xl border border-amber-200/80 space-y-1 cursor-pointer hover:border-amber-400 transition-all group"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10.5px] font-bold uppercase tracking-wider text-amber-700">
                            Stopover {idx + 1}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-white border border-amber-200 text-amber-800 group-hover:bg-primary group-hover:text-white group-hover:border-primary transition-colors">
                            <MapPin className="w-3 h-3" />
                            <span>Map</span>
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-900 leading-snug">
                          {stop.address}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Vehicle & Trip Specs */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-1.5">
                  <span className="text-[10px] text-slate-700 uppercase font-bold tracking-wider block">
                    Trip Type
                  </span>
                  <span className="text-[13px] font-bold text-slate-900 capitalize block">
                    {booking.tripType ? booking.tripType.replace('_', ' ') : '—'}
                  </span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-1.5">
                  <span className="text-[10px] text-slate-700 uppercase font-bold tracking-wider block">
                    Duration
                  </span>
                  <span className="text-[13px] font-bold text-slate-900 tabular-nums block">
                    {booking.durationHours
                      ? `${booking.durationHours} Hours`
                      : booking.durationDays
                        ? `${booking.durationDays} Day${booking.durationDays > 1 ? 's' : ''}`
                        : '—'}
                  </span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-1.5">
                  <span className="text-[10px] text-slate-700 uppercase font-bold tracking-wider block">
                    Vehicle Type
                  </span>
                  <span className="text-[13px] font-bold text-slate-900 capitalize block">
                    {booking.vehicleInfo?.type || 'Sedan'}
                  </span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-1.5">
                  <span className="text-[10px] text-slate-700 uppercase font-bold tracking-wider block">
                    Transmission
                  </span>
                  <span className="text-[13px] font-bold text-slate-900 capitalize block">
                    {booking.vehicleInfo?.transmission || 'Manual'}
                  </span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-1.5">
                  <span className="text-[10px] text-slate-700 uppercase font-bold tracking-wider block">
                    Plate Number
                  </span>
                  <span className="text-xs font-mono font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200 inline-block">
                    {booking.vehicleInfo?.vehicleNumber || 'Unassigned'}
                  </span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-1.5">
                  <span className="text-[10px] text-slate-700 uppercase font-bold tracking-wider block">
                    Booking Mode
                  </span>
                  <span className="text-[13px] font-bold text-slate-900 capitalize block">
                    {booking.bookingMode}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Notes & Administration */}
          {(booking.adminNotes || booking.driverNotes || booking.cancellationReason) && (
            <div className="card-white p-5 space-y-3">
              <div className="flex items-center gap-2 text-slate-800 font-bold text-xs uppercase tracking-wider border-b border-stone-200 pb-2">
                <FileText className="w-4 h-4 text-slate-500" />
                <span>Notes & Booking Logs</span>
              </div>

              {booking.adminNotes && (
                <div className="text-xs">
                  <span className="font-bold text-slate-700 block mb-0.5">Admin Notes:</span>
                  <p className="text-slate-600 bg-stone-50 p-2.5 rounded-lg border border-stone-200">
                    {booking.adminNotes}
                  </p>
                </div>
              )}

              {booking.driverNotes && (
                <div className="text-xs">
                  <span className="font-bold text-slate-700 block mb-0.5">Driver Notes:</span>
                  <p className="text-slate-600 bg-stone-50 p-2.5 rounded-lg border border-stone-200">
                    {booking.driverNotes}
                  </p>
                </div>
              )}

              {booking.cancellationReason && (
                <div className="text-xs">
                  <span className="font-bold text-rose-700 block mb-0.5">Cancellation Reason:</span>
                  <p className="text-rose-700 bg-rose-50 p-2.5 rounded-lg border border-rose-200">
                    {booking.cancellationReason}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Sidebar: Pricing & Timeline */}
        <div className="space-y-6">
          {/* Pricing Card */}
          <div className="card-white overflow-hidden shadow-2xs">
            <div className="bg-primary px-4 py-2.5 flex items-center justify-between text-white">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-md bg-white/15 flex items-center justify-center text-white backdrop-blur-xs">
                  <CreditCard className="w-3.5 h-3.5" />
                </div>
                <h4 className="font-bold text-xs uppercase tracking-wider text-white">
                  Fare & Financials
                </h4>
              </div>
              <span className="text-[10px] font-bold bg-emerald-500/30 text-emerald-200 px-2 py-0.5 rounded-full tracking-wide">
                0% Fee
              </span>
            </div>

            <div className="p-5 space-y-4">
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between py-1 border-b border-slate-100">
                  <span className="font-semibold text-slate-700">Base Amount</span>
                  <span className="font-bold text-slate-900 font-semibold tabular-nums">
                    {formatCurrency(booking.pricing.totalAmount)}
                  </span>
                </div>

                {booking.pricing.extraKmAmount > 0 && (
                  <div className="flex items-center justify-between py-1 border-b border-slate-100">
                    <span className="font-semibold text-slate-700">Extra KM Charges</span>
                    <span className="font-bold text-slate-900 font-semibold tabular-nums">
                      {formatCurrency(booking.pricing.extraKmAmount)}
                    </span>
                  </div>
                )}

                {booking.pricing.driverAllowance > 0 && (
                  <div className="flex items-center justify-between py-1 border-b border-slate-100">
                    <span className="font-semibold text-slate-700">Driver Allowance</span>
                    <span className="font-bold text-slate-900 font-semibold tabular-nums">
                      {formatCurrency(booking.pricing.driverAllowance)}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between py-1 border-b border-slate-100">
                  <span className="font-semibold text-slate-700">Driver Direct Fee</span>
                  <span className="font-bold text-slate-900 font-semibold tabular-nums">
                    {formatCurrency(booking.pricing.driverFee)}
                  </span>
                </div>

                {/* ZERO PLATFORM COMMISSION */}
                <div className="flex items-center justify-between py-2 px-2.5 bg-emerald-50 rounded-lg border border-emerald-200 text-emerald-800 font-semibold text-xs">
                  <div className="flex items-center gap-1.5">
                    <Percent className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Platform Commission</span>
                  </div>
                  <span className="font-bold text-emerald-700 font-mono tabular-nums">₹0 (0%)</span>
                </div>

                {booking.pricing.taxAmount > 0 && (
                  <div className="flex items-center justify-between py-1">
                    <span className="font-semibold text-slate-700">Tax / GST</span>
                    <span className="font-bold text-slate-900 font-mono tabular-nums">
                      {formatCurrency(booking.pricing.taxAmount)}
                    </span>
                  </div>
                )}
              </div>

              <div className="border-t border-stone-200 pt-3 flex items-center justify-between">
                <div>
                  <span className="text-[10.5px] text-slate-600 uppercase font-bold tracking-wider block">
                    Total Amount
                  </span>
                  <span className="text-xl font-bold text-slate-900 font-mono tabular-nums">
                    {formatCurrency(booking.pricing.totalAmount)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Payment Method</span>
                  <span className="text-xs font-bold text-slate-800 uppercase">{booking.paymentMethod}</span>
                </div>
              </div>

              <div className="bg-stone-50 p-2.5 rounded-lg border border-stone-200 text-xs flex items-center justify-between">
                <span className="text-slate-500 font-medium">Payment Status:</span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${booking.paymentStatus === 'paid'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                    }`}
                >
                  {booking.paymentStatus}
                </span>
              </div>
            </div>
          </div>

          {/* Ride Lifecycle Timeline */}
          {/* <div className="card-white p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-stone-200 pb-2">
              <h4 className="font-bold text-xs uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-primary" />
                <span>Ride Lifecycle Timeline</span>
              </h4>
              <span className="text-[10px] text-slate-400 font-medium">Status & Time</span>
            </div>

            <div className="space-y-4 text-xs">
              {timelineSteps.map((step, idx) => (
                <div key={step.label} className="flex items-start gap-3 relative">
                  {idx < timelineSteps.length - 1 && (
                    <div
                      className={`absolute left-2.5 top-5 w-0.5 h-8 ${step.isCancelled
                        ? 'bg-rose-400'
                        : step.done
                          ? 'bg-emerald-500'
                          : 'bg-slate-200'
                        }`}
                    />
                  )}
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 z-10 ${step.isCancelled
                      ? 'bg-rose-600 text-white'
                      : step.done
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-400 border border-slate-300'
                      }`}
                  >
                    {step.isCancelled ? (
                      <XCircle className="w-3.5 h-3.5" />
                    ) : step.done ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <div className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`font-bold text-xs block ${step.isCancelled
                          ? 'text-rose-700'
                          : step.done
                            ? 'text-slate-900'
                            : 'text-slate-400'
                          }`}
                      >
                        {step.label}
                      </span>
                    </div>

                    {step.time ? (
                      <div className="flex items-center gap-1 text-[10.5px] font-mono text-emerald-700 font-semibold mt-0.5">
                        <Clock className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span>{step.time}</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1 text-[10px] font-mono text-slate-400 mt-0.5">
                        <Clock className="w-2.5 h-2.5 text-slate-300 shrink-0" />
                        <span>{step.done ? 'Recorded' : 'Pending'}</span>
                      </div>
                    )}

                    {step.subtext && (
                      <span className="text-[10px] text-slate-500 block mt-0.5 truncate">
                        {step.subtext}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div> */}

          {/* Quick Actions Card */}
          {isTripActive && (
            <div className="card-white p-4 space-y-2">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center justify-between">
                <span>Lifecycle Actions</span>
                <span className="text-[10px] text-slate-400 font-normal">Direct Dispatch</span>
              </h4>

              {isPending && (
                <button
                  onClick={() => {
                    setSelectedDriverId('');
                    setIsAssignModalOpen(true);
                  }}
                  className="w-full py-2 bg-primary hover:bg-primary-hover text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs active:scale-98"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Assign Fulfilling Driver</span>
                </button>
              )}

              {isAssigned && (
                <>
                  <button
                    onClick={() => handleQuickStatusChange('driver_arrived', 'Driver marked as arrived at pickup location.')}
                    disabled={isSubmitting}
                    className="w-full py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs disabled:opacity-50 active:scale-98"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Mark Driver Arrived</span>
                  </button>
                  <button
                    onClick={() => handleQuickStatusChange('trip_started', 'Ride started! Trip is now in-transit.')}
                    disabled={isSubmitting}
                    className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs disabled:opacity-50 active:scale-98"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Start Ride</span>
                  </button>
                  <button
                    onClick={() => {
                      setSelectedDriverId(booking.driverId || '');
                      setIsAssignModalOpen(true);
                    }}
                    className="w-full py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Reassign Driver</span>
                  </button>
                </>
              )}

              {isArrived && (
                <>
                  <button
                    onClick={() => handleQuickStatusChange('trip_started', 'Ride started! Trip is now in-transit.')}
                    disabled={isSubmitting}
                    className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs disabled:opacity-50 active:scale-98"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Start Ride</span>
                  </button>
                  <button
                    onClick={() => {
                      setSelectedDriverId(booking.driverId || '');
                      setIsAssignModalOpen(true);
                    }}
                    className="w-full py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Reassign Driver</span>
                  </button>
                </>
              )}

              {isStarted && (
                <button
                  onClick={() => handleQuickStatusChange('trip_completed', 'Ride marked as completed! 100% fare settled to driver.')}
                  disabled={isSubmitting}
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs disabled:opacity-50 active:scale-98"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Complete Ride</span>
                </button>
              )}

              <button
                onClick={() => {
                  setNewStatus(booking.status);
                  setIsStatusModalOpen(true);
                }}
                className="w-full py-2 bg-stone-50 hover:bg-stone-100 text-stone-700 border border-stone-200 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Override Status</span>
              </button>

              <button
                onClick={() => setIsCancelModalOpen(true)}
                className="w-full py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Cancel Booking</span>
              </button>
            </div>
          )}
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
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">
              Select Active Driver ({availableDrivers.length} Available)
            </label>
            <select
              value={selectedDriverId}
              onChange={(e) => setSelectedDriverId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-slate-800"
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
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">
              Administrative Notes (Optional)
            </label>
            <textarea
              value={assignNotes}
              onChange={(e) => setAssignNotes(e.target.value)}
              rows={2}
              placeholder="e.g., Assigned per source driver's request."
              className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-slate-800"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-stone-200">
            <button
              type="button"
              onClick={() => setIsAssignModalOpen(false)}
              className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-stone-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !selectedDriverId}
              className="px-4 py-1.5 text-xs font-bold text-white bg-primary hover:bg-primary-hover rounded-lg transition-colors disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
            >
              {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}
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
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">
              Cancellation Reason
            </label>
            <select
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-slate-800"
            >
              <option value="Source driver requested trip cancellation">Source driver requested trip cancellation</option>
              <option value="Customer cancelled the ride">Customer cancelled the ride</option>
              <option value="No fulfilling driver available">No fulfilling driver available</option>
              <option value="Duplicate booking created">Duplicate booking created</option>
              <option value="Vehicle breakdown / emergency">Vehicle breakdown / emergency</option>
            </select>
          </div>

          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>This action will cancel the ride dispatch. Both drivers will be notified.</span>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-stone-200">
            <button
              type="button"
              onClick={() => setIsCancelModalOpen(false)}
              className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-stone-100 rounded-lg"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
            >
              {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <XCircle className="w-3.5 h-3.5" />}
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
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">
              Booking Status
            </label>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-slate-800"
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
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">
              Status Change Notes (Optional)
            </label>
            <textarea
              value={statusNotes}
              onChange={(e) => setStatusNotes(e.target.value)}
              rows={2}
              placeholder="e.g., Driver completed ride manually."
              className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-slate-800"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-stone-200">
            <button
              type="button"
              onClick={() => setIsStatusModalOpen(false)}
              className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-stone-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-1.5 text-xs font-bold text-white bg-primary hover:bg-primary-hover rounded-lg transition-colors disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
            >
              {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
              <span>Save Status</span>
            </button>
          </div>
        </form>
      </Modal>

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
          embedSrc = mapsApiKey
            ? `https://www.google.com/maps/embed/v1/directions?key=${encodeURIComponent(mapsApiKey)}&origin=${encodeURIComponent(selectedMapLocation.origin)}&destination=${encodeURIComponent(selectedMapLocation.destination)}${waypointsParam ? `&waypoints=${encodeURIComponent(waypointsParam)}` : ''}&mode=driving`
            : `https://maps.google.com/maps?saddr=${encodeURIComponent(selectedMapLocation.origin)}&daddr=${encodeURIComponent(selectedMapLocation.destination)}&output=embed`;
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
                      Drop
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
    </div>
  );
}

'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useDtoDBookingStore, DtoDBooking } from '@/store/useDtoDBookingStore';
import { useToast } from '@/context/ToastContext';
import Modal from '@/components/ui/Modal';
import DataTable, { Column } from '@/components/ui/DataTable';
import MetricCard, { MetricAccentColor } from '@/components/ui/MetricCard';
import {
  CalendarCheck,
  Search,
  Filter,
  Car,
  UserCheck,
  Clock,
  Eye,
  UserPlus,
  XCircle,
  MapPin,
  Sparkles,
  RefreshCw,
  AlertCircle,
  Loader2,
  Percent,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Phone,
  User,
  Radio,
} from 'lucide-react';

export default function DtoDBookingsView() {
  const { toast } = useToast();

  const {
    bookings,
    counts,
    pagination,
    availableDrivers,
    isLoading,
    isSubmitting,
    fetchBookings,
    fetchAvailableDrivers,
    assignDriverToBooking,
    updateBookingStatus,
    cancelBooking,
  } = useDtoDBookingStore();

  const [typeFilter, setTypeFilter] = useState<'All' | 'Local' | 'Outstation'>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const PAGE_LIMIT = 10;

  // Selected Booking for Full Detail Modal
  const [detailBooking, setDetailBooking] = useState<DtoDBooking | null>(null);

  // Assign Driver Modal
  const [assigningBooking, setAssigningBooking] = useState<DtoDBooking | null>(null);
  const [selectedDriverForAssign, setSelectedDriverForAssign] = useState<string>('');
  const [assignNotes, setAssignNotes] = useState<string>('');

  // Cancel Booking Modal
  const [cancellingBooking, setCancellingBooking] = useState<DtoDBooking | null>(null);
  const [cancelReason, setCancelReason] = useState<string>('Source driver requested trip cancellation');

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Fetch bookings when filters change
  useEffect(() => {
    fetchBookings({
      page: currentPage,
      limit: PAGE_LIMIT,
      serviceType: typeFilter !== 'All' ? typeFilter.toLowerCase() : undefined,
      status: statusFilter !== 'All' ? statusFilter : undefined,
      search: debouncedSearch.trim() || undefined,
    });
  }, [currentPage, typeFilter, statusFilter, debouncedSearch, fetchBookings]);

  // Load available drivers on mount
  useEffect(() => {
    fetchAvailableDrivers();
  }, [fetchAvailableDrivers]);

  // Handle Assign Driver Submit
  const handleAssignSubmit = async () => {
    if (!assigningBooking || !selectedDriverForAssign) {
      toast.error('Select Driver', 'Please select a driver to fulfill this trip.');
      return;
    }

    const res = await assignDriverToBooking(
      assigningBooking.bookingId || assigningBooking.id,
      selectedDriverForAssign,
      assignNotes
    );

    if (res.success) {
      toast.success('Driver Assigned', res.message || 'Driver assigned to D-to-D booking successfully.');
      setAssigningBooking(null);
      setSelectedDriverForAssign('');
      setAssignNotes('');
    } else {
      toast.error('Assignment Failed', res.error || 'Failed to assign driver.');
    }
  };

  // Handle Cancel Submit
  const handleCancelSubmit = async () => {
    if (!cancellingBooking) return;

    const res = await cancelBooking(
      cancellingBooking.bookingId || cancellingBooking.id,
      cancelReason
    );

    if (res.success) {
      toast.success('Trip Cancelled', 'Driver-to-Driver booking has been cancelled.');
      setCancellingBooking(null);
      setCancelReason('Source driver requested trip cancellation');
    } else {
      toast.error('Cancellation Failed', res.error || 'Could not cancel booking.');
    }
  };

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // Status Timestamp Helper
  const getRowStatusTime = (row?: DtoDBooking) => {
    if (!row) return null;
    const s = (row.status || row.bookingStatus || '').toLowerCase();
    let dateStr: string | null | undefined = null;
    switch (s) {
      case 'trip_completed':
      case 'completed':
        dateStr = row.tripCompletedAt;
        break;
      case 'trip_started':
      case 'service started':
        dateStr = row.tripStartedAt;
        break;
      case 'driver_arriving':
      case 'driver_arrived':
        dateStr = row.driverArrivedAt;
        break;
      case 'driver_assigned':
      case 'driver assigned':
        dateStr = row.driverAssignedAt;
        break;
      case 'cancelled':
        dateStr = row.cancelledAt;
        break;
      case 'pending':
      default:
        dateStr = row.createdAt;
        break;
    }

    if (!dateStr) return null;
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return null;
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  // Initials helper for gradient avatars
  const getInitials = (name?: string) => {
    if (!name) return 'D';
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('');
  };

  // Status Badge Helper with Time
  const renderStatusBadge = (status: string, row?: DtoDBooking) => {
    const s = (status || '').toLowerCase();
    const timeStr = getRowStatusTime(row);
    let badge = null;

    switch (s) {
      case 'trip_completed':
      case 'completed':
        badge = (
          <span className="inline-flex items-center rounded-full bg-[#10b981]/10 px-2.5 py-0.5 text-xs font-medium text-[#10b981] whitespace-nowrap">
            Completed
          </span>
        );
        break;
      case 'trip_started':
      case 'service started':
        badge = (
          <span className="inline-flex items-center rounded-full bg-[#3b82f6]/10 px-2.5 py-0.5 text-xs font-medium text-[#3b82f6] whitespace-nowrap">
            Trip In-Progress
          </span>
        );
        break;
      case 'driver_assigned':
      case 'driver assigned':
        badge = (
          <span className="inline-flex items-center rounded-full bg-[#6366f1]/10 px-2.5 py-0.5 text-xs font-medium text-[#6366f1] whitespace-nowrap">
            Driver Assigned
          </span>
        );
        break;
      case 'driver_arriving':
      case 'driver_arrived':
        badge = (
          <span className="inline-flex items-center rounded-full bg-[#8b5cf6]/10 px-2.5 py-0.5 text-xs font-medium text-[#8b5cf6] whitespace-nowrap">
            Arrived at Pickup
          </span>
        );
        break;
      case 'cancelled':
        badge = (
          <span className="inline-flex items-center rounded-full bg-[#ef4444]/10 px-2.5 py-0.5 text-xs font-medium text-[#ef4444] whitespace-nowrap">
            Cancelled
          </span>
        );
        break;
      case 'pending':
      default:
        badge = (
          <span className="inline-flex items-center rounded-full bg-[#f59e0b]/10 px-2.5 py-0.5 text-xs font-medium text-[#f59e0b] whitespace-nowrap">
            Searching Driver
          </span>
        );
        break;
    }

    return (
      <div className="space-y-1 whitespace-nowrap">
        {badge}
        {timeStr && (
          <p className="text-xs text-[#6b7280] whitespace-nowrap">
            {timeStr}
          </p>
        )}
      </div>
    );
  };

  // Table Columns
  const columns: Column<DtoDBooking>[] = [
    {
      key: 'bookingNumber',
      header: 'Booking',
      className: 'w-px whitespace-nowrap',
      render: (row: DtoDBooking) => (
        <div>
          <Link
            href={`/admin/d-to-d-bookings/${row.id}`}
            className="font-semibold text-[#111827] transition-colors hover:text-[#6366f1] inline-block whitespace-nowrap"
          >
            {row.bookingNumber}
          </Link>
          <p className="text-xs text-[#6b7280] mt-0.5 whitespace-nowrap">
            {row.bookingDate} · {row.bookingTime}
          </p>
        </div>
      ),
    },
    {
      key: 'sourceDriver',
      header: 'Source Driver (Initiator)',
      className: 'min-w-[200px] whitespace-nowrap',
      render: (row: DtoDBooking) => (
        <div className="flex items-center gap-2 whitespace-nowrap">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-blue-600 text-xs font-semibold text-white">
            {getInitials(row.sourceDriver?.name)}
          </div>
          <div className="min-w-0">
            <p className="truncate font-medium text-[#111827] whitespace-nowrap">
              {row.sourceDriver?.name || 'Peer Driver'}
            </p>
            <p className="truncate text-xs text-[#6b7280] tabular-nums whitespace-nowrap">
              {row.sourceDriver?.phone || 'No phone'}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'serviceType',
      header: 'Type',
      className: 'w-px whitespace-nowrap',
      render: (row: DtoDBooking) => {
        const isOutstation = row.serviceType?.toLowerCase() === 'outstation';
        return (
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize whitespace-nowrap ${isOutstation
              ? 'bg-[#3b82f6]/10 text-[#3b82f6]'
              : 'bg-[#6366f1]/10 text-[#6366f1]'
              }`}
          >
            {row.serviceType}
          </span>
        );
      },
    },
    {
      key: 'fulfillingDriver',
      header: 'Fulfilling Driver',
      className: 'whitespace-nowrap',
      render: (row: DtoDBooking) => {
        if (!row.driver) {
          return (
            <button
              onClick={() => {
                setAssigningBooking(row);
                setSelectedDriverForAssign('');
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#6366f1] bg-[#6366f1]/10 hover:bg-[#6366f1]/20 rounded-md transition-colors cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Assign</span>
            </button>
          );
        }

        return (
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-semibold text-white">
              {getInitials(row.driver.name)}
            </div>
            <div className="min-w-0">
              <p className="truncate font-medium text-[#111827]">
                {row.driver.name}
              </p>
              <p className="truncate text-xs text-[#6b7280] tabular-nums">
                {row.driver.phone || 'N/A'}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      key: 'vehicleRoute',
      header: 'Vehicle & Route',
      render: (row: DtoDBooking) => (
        <div className="space-y-1 max-w-[230px]">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#111827]">
            <Car className="w-3.5 h-3.5 text-[#6b7280] shrink-0" />
            <span className="capitalize truncate">{row.vehicleInfo.type} ({row.vehicleInfo.transmission})</span>
          </div>
          <div className="text-xs text-[#6b7280] truncate flex items-center gap-1" title={row.pickupLocation}>
            <MapPin className="w-3.5 h-3.5 text-[#10b981] shrink-0" />
            <span className="truncate">{row.pickupLocation}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'pricing',
      header: 'Total',
      className: 'whitespace-nowrap',
      render: (row: DtoDBooking) => (
        <span className="font-semibold text-[#111827] tabular-nums whitespace-nowrap">
          {formatCurrency(row.pricing.totalAmount)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      className: 'w-px whitespace-nowrap',
      render: (row: DtoDBooking) => renderStatusBadge(row.status, row),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row: DtoDBooking) => (
        <div className="flex items-center justify-end gap-1">
          <Link
            href={`/admin/d-to-d-bookings/${row.id}`}
            className="flex h-8 w-8 items-center justify-center rounded-md bg-[#023526]/10 text-[#023526] transition-colors hover:bg-[#023526]/20 cursor-pointer"
            title="View Full Details"
            aria-label="View booking"
          >
            <Eye className="h-4 w-4" />
          </Link>
        </div>
      ),
    },
  ];

  const statCards: {
    label: string;
    value: string | number;
    subtext: string;
    icon: any;
    accentColor: MetricAccentColor;
    iconColor?: string;
    valueColor?: string;
    subtextColor?: string;
  }[] = [
      {
        label: 'Total Bookings',
        value: counts?.total ?? bookings.length,
        subtext: `${counts?.active ?? 0} Active • ${counts?.completed ?? 0} Completed`,
        icon: CalendarCheck,
        accentColor: 'indigo',
        valueColor: 'text-[#111827]',
      },
      {
        label: 'Active Trips',
        value: counts?.active ?? 0,
        subtext: 'In-Transit & Dispatched',
        icon: Radio,
        accentColor: 'blue',
        iconColor: 'animate-pulse',
        valueColor: 'text-[#111827]',
        subtextColor: 'text-[#6b7280] font-medium',
      },
      {
        label: 'Completed Trips',
        value: counts?.completed ?? 0,
        subtext: 'Successfully Fulfilled',
        icon: CheckCircle2,
        accentColor: 'emerald',
        valueColor: 'text-[#111827]',
        subtextColor: 'text-[#6b7280] font-medium',
      },
      {
        label: 'Cancelled Trips',
        value: counts?.cancelled ?? 0,
        subtext: 'Declined or Cancelled',
        icon: XCircle,
        accentColor: 'rose',
        valueColor: 'text-[#111827]',
        subtextColor: 'text-[#6b7280] font-medium',
      },
    ];

  const statuses = [
    { label: 'All Statuses', value: 'All' },
    { label: 'Pending (Searching)', value: 'pending' },
    { label: 'Driver Assigned', value: 'driver_assigned' },
    { label: 'Driver Arriving', value: 'driver_arriving' },
    { label: 'Trip In-Progress', value: 'trip_started' },
    { label: 'Completed', value: 'trip_completed' },
    { label: 'Cancelled', value: 'cancelled' },
  ];

  const handleTypeFilter = (val: 'All' | 'Local' | 'Outstation') => {
    setTypeFilter(val);
    setCurrentPage(1);
  };

  const handleStatusFilter = (val: string) => {
    setStatusFilter(val);
    setCurrentPage(1);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* 1. TOP METRICS DASHBOARD CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat) => (
          <MetricCard
            key={stat.label}
            label={stat.label}
            value={stat.value}
            // subtext={stat.subtext}
            icon={stat.icon}
            accentColor={stat.accentColor}
            iconColor={stat.iconColor}
            valueColor={stat.valueColor}
            subtextColor={stat.subtextColor}
          />
        ))}
      </div>

      {/* 2. DATA TABLE WITH INTEGRATED SEARCH & FILTERS */}
      <DataTable<DtoDBooking>
        columns={columns}
        data={bookings}
        keyExtractor={(row) => row.id}
        isLoading={isLoading}
        searchPlaceholder="Search D2D ID, driver name, phone..."
        serverSearch={true}
        searchValue={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          setCurrentPage(1);
        }}
        emptyMessage={
          isLoading
            ? 'Loading peer bookings from database...'
            : 'No Driver-to-Driver bookings match the current filter or search criteria.'
        }
        pageSize={PAGE_LIMIT}
        serverPagination={{
          currentPage,
          totalPages: pagination?.totalPages ?? 1,
          totalItems: pagination?.total ?? bookings.length,
          onPageChange: (page: number) => setCurrentPage(page),
        }}
        headerActions={
          <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full sm:w-auto">
            <button
              onClick={() => {
                setCurrentPage(1);
                fetchBookings(
                  {
                    page: 1,
                    limit: PAGE_LIMIT,
                    serviceType: typeFilter !== 'All' ? typeFilter.toLowerCase() : undefined,
                    status: statusFilter !== 'All' ? statusFilter : undefined,
                    search: debouncedSearch.trim() || undefined,
                  },
                  false
                );
                fetchAvailableDrivers();
              }}
              disabled={isLoading}
              className="h-9 px-3 border border-[#e5e7eb] text-[#374151] hover:text-[#111827] hover:bg-[#f3f4f6] rounded-lg text-sm font-medium flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
              title="Refresh Bookings"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-[#6366f1]' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <div className="flex items-center gap-1.5 text-xs font-medium text-[#6b7280]">
              <Filter className="w-3.5 h-3.5" /> Type:
            </div>
            <select
              value={typeFilter}
              onChange={(e) => handleTypeFilter(e.target.value as 'All' | 'Local' | 'Outstation')}
              className="h-9 text-sm bg-white border border-[#e5e7eb] rounded-lg px-3 font-medium text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#6366f1]"
            >
              <option value="All">All Types</option>
              <option value="Local">Local City</option>
              <option value="Outstation">Outstation</option>
            </select>

            <div className="flex items-center gap-1.5 text-xs font-medium text-[#6b7280]">
              Status:
            </div>
            <select
              value={statusFilter}
              onChange={(e) => handleStatusFilter(e.target.value)}
              className="h-9 text-sm bg-white border border-[#e5e7eb] rounded-lg px-3 font-medium text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#6366f1]"
            >
              {statuses.map((st) => (
                <option key={st.value} value={st.value}>
                  {st.label}
                </option>
              ))}
            </select>
          </div>
        }
      />

      {/* 4. MODAL: ASSIGN DRIVER */}
      {assigningBooking && (
        <Modal
          isOpen={!!assigningBooking}
          onClose={() => setAssigningBooking(null)}
          title={`Assign Driver to ${assigningBooking.bookingNumber}`}
          subtitle="Select an approved, active driver from the fleet to fulfill this peer booking."
        >
          <div className="space-y-4 pt-2">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                Available Approved Drivers ({availableDrivers.length})
              </label>
              <select
                value={selectedDriverForAssign}
                onChange={(e) => setSelectedDriverForAssign(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-slate-800"
              >
                <option value="">-- Select a driver --</option>
                {availableDrivers.map((driver) => (
                  <option key={driver.id} value={driver.id}>
                    {driver.name} · {driver.phone} ({driver.dutyStatus}) - ★{driver.rating}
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
                placeholder="Reason or dispatch notes for this assignment..."
                className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-slate-800"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-200">
              <button
                type="button"
                onClick={() => setAssigningBooking(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-stone-100 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAssignSubmit}
                disabled={isSubmitting || !selectedDriverForAssign}
                className="px-4 py-2 text-xs font-semibold bg-[#0b2920] hover:bg-[#064233] text-white rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Assigning...</span>
                  </>
                ) : (
                  <span>Confirm Assignment</span>
                )}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* 5. MODAL: CANCEL BOOKING */}
      {cancellingBooking && (
        <Modal
          isOpen={!!cancellingBooking}
          onClose={() => setCancellingBooking(null)}
          title={`Cancel Trip ${cancellingBooking.bookingNumber}`}
          subtitle="Are you sure you want to cancel this Driver-to-Driver booking?"
        >
          <div className="space-y-4 pt-2">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                Cancellation Reason
              </label>
              <textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                rows={3}
                placeholder="Explain why this D2D booking is being cancelled..."
                className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-rose-600"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-200">
              <button
                type="button"
                onClick={() => setCancellingBooking(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-stone-100 rounded-xl transition-colors cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleCancelSubmit}
                disabled={isSubmitting || !cancelReason.trim()}
                className="px-4 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Cancelling...</span>
                  </>
                ) : (
                  <span>Cancel Booking</span>
                )}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* 6. MODAL: DETAILED BOOKING VIEW */}
      {detailBooking && (
        <Modal
          isOpen={!!detailBooking}
          onClose={() => setDetailBooking(null)}
          title={`Booking Details: ${detailBooking.bookingNumber}`}
          subtitle={`Created on ${detailBooking.bookingDate} · 0% Platform Fee`}
        >
          <div className="space-y-4 pt-2 text-xs">
            {/* Drivers Comparison Box */}
            <div className="grid grid-cols-2 gap-3 p-3 bg-stone-50 rounded-xl border border-stone-200">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                  Source Driver (Initiator)
                </span>
                <p className="font-bold text-slate-900">{detailBooking.sourceDriver?.name || 'Peer Driver'}</p>
                <p className="text-slate-500">{detailBooking.sourceDriver?.phone || 'No phone'}</p>
              </div>

              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                  Fulfilling Driver
                </span>
                <p className="font-bold text-slate-900">{detailBooking.driver?.name || 'Unassigned'}</p>
                <p className="text-slate-500">{detailBooking.driver?.phone || 'Awaiting acceptance'}</p>
              </div>
            </div>

            {/* Route & Times */}
            <div className="space-y-2 p-3 bg-white rounded-xl border border-stone-200">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-slate-700">Pickup: </span>
                  <span className="text-slate-600">{detailBooking.pickupLocation}</span>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-slate-700">Drop: </span>
                  <span className="text-slate-600">{detailBooking.dropLocation}</span>
                </div>
              </div>
            </div>

            {/* Financial Breakdown */}
            <div className="p-3 bg-emerald-50/50 rounded-xl border border-emerald-200 space-y-1.5">
              <div className="flex items-center justify-between text-slate-600">
                <span>Base Driver Fee:</span>
                <span>{formatCurrency(detailBooking.pricing.driverFee || detailBooking.pricing.baseAmount)}</span>
              </div>
              <div className="flex items-center justify-between font-semibold text-emerald-800">
                <span>Platform Commission Charge:</span>
                <span>₹0.00 (Waived)</span>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-emerald-200/80 font-bold text-slate-900 text-sm">
                <span>Total Amount:</span>
                <span>{formatCurrency(detailBooking.pricing.totalAmount)}</span>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setDetailBooking(null)}
                className="px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

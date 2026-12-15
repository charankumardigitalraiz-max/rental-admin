'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useDriverBookingStore } from '@/store/useDriverBookingStore';
import { useToast } from '@/context/ToastContext';
import { DriverBooking, DriverBookingStatus } from '@/types';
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
  Radio,
  CheckCircle2,
  TrendingUp,
  Phone,
  ChevronDown,
  Check,
  X,
} from 'lucide-react';

export default function DriverBookingsView() {
  const { toast } = useToast();

  const {
    driverBookings,
    counts,
    pagination,
    availableDrivers,
    isLoading,
    isSubmitting,
    fetchDriverBookings,
    fetchAvailableDrivers,
    assignDriverToBooking,
    updateDriverBookingStatus,
    cancelDriverBooking,
  } = useDriverBookingStore();

  const [typeFilter, setTypeFilter] = useState<'All' | 'Local' | 'Outstation'>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const PAGE_LIMIT = 10;

  // Assign / Reassign Driver Modal State
  const [assigningBooking, setAssigningBooking] = useState<DriverBooking | null>(null);
  const [selectedDriverForAssign, setSelectedDriverForAssign] = useState<string>('');
  const [assignNotes, setAssignNotes] = useState<string>('');
  const [driverSearch, setDriverSearch] = useState<string>('');
  const [isSearchingDrivers, setIsSearchingDrivers] = useState<boolean>(false);
  const [selectedDriverOption, setSelectedDriverOption] = useState<(typeof availableDrivers)[number] | null>(null);
  const [isDriverDropdownOpen, setIsDriverDropdownOpen] = useState<boolean>(false);
  const [dropdownCoords, setDropdownCoords] = useState<{
    top: number;
    left: number;
    width: number;
    openUpward: boolean;
  } | null>(null);
  const driverDropdownRef = useRef<HTMLDivElement | null>(null);
  const driverMenuRef = useRef<HTMLDivElement | null>(null);

  const toggleDriverDropdown = () => {
    if (isDriverDropdownOpen) {
      setIsDriverDropdownOpen(false);
      return;
    }
    if (driverDropdownRef.current) {
      const rect = driverDropdownRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const openUpward = spaceBelow < 250 && rect.top > 250;
      setDropdownCoords({
        top: openUpward ? rect.top - 6 : rect.bottom + 6,
        left: rect.left,
        width: rect.width,
        openUpward,
      });
    }
    setIsDriverDropdownOpen(true);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const insideTrigger = driverDropdownRef.current?.contains(target);
      const insideMenu = driverMenuRef.current?.contains(target);
      if (!insideTrigger && !insideMenu) {
        setIsDriverDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Cancel Booking Modal State
  const [cancellingBooking, setCancellingBooking] = useState<DriverBooking | null>(null);
  const [cancelReason, setCancelReason] = useState<string>('Customer requested cancellation');

  // Debounce search query to prevent excessive backend queries (300ms)
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Load available drivers on mount
  useEffect(() => {
    fetchAvailableDrivers();
  }, [fetchAvailableDrivers]);

  // Dynamic server-side search for available drivers when Assign modal is open
  useEffect(() => {
    if (!assigningBooking) return;
    let active = true;
    const timer = setTimeout(async () => {
      setIsSearchingDrivers(true);
      await fetchAvailableDrivers(driverSearch.trim() || undefined);
      if (active) setIsSearchingDrivers(false);
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [driverSearch, assigningBooking, fetchAvailableDrivers]);

  // Dynamic server fetch — runs whenever page, typeFilter, statusFilter, or search changes
  useEffect(() => {
    fetchDriverBookings(
      {
        page: currentPage,
        limit: PAGE_LIMIT,
        search: debouncedSearch.trim() || undefined,
        ...(typeFilter !== 'All' ? { serviceType: typeFilter } : {}),
        ...(statusFilter !== 'All' ? { status: statusFilter } : {}),
      },
      false
    );
  }, [currentPage, typeFilter, statusFilter, debouncedSearch, fetchDriverBookings]);

  const statuses: string[] = [
    'All',
    'Pending',
    'Searching Driver',
    'Driver Assigned',
    'Driver Arriving',
    'Service Started',
    'Completed',
    'Cancelled',
    'Rejected',
    'No Driver Found',
  ];

  // When filters are active, keep client-side filtering as secondary pass
  // (server already pre-filters, but local filter avoids stale flicker)
  const filteredBookings = driverBookings.filter((b) => {
    const matchesType = typeFilter === 'All' || b.bookingType === typeFilter;
    const matchesStatus = statusFilter === 'All' || b.status === statusFilter;
    return matchesType && matchesStatus;
  });

  // Reset to page 1 when filters change
  const handleTypeFilter = (val: 'All' | 'Local' | 'Outstation') => {
    setTypeFilter(val);
    setCurrentPage(1);
  };
  const handleStatusFilter = (val: string) => {
    setStatusFilter(val);
    setCurrentPage(1);
  };

  const totalBookings = counts?.total ?? driverBookings.length;
  const activeBookingsCount =
    counts?.active ??
    driverBookings.filter(
      (b) =>
        b.status === 'Service Started' ||
        b.status === 'Driver Arriving' ||
        b.status === 'Driver Assigned' ||
        b.status === 'Searching Driver' ||
        b.status === 'Pending'
    ).length;
  const completedBookingsCount =
    counts?.completed ?? driverBookings.filter((b) => b.status === 'Completed').length;
  const totalRevenue =
    counts?.totalRevenue ??
    driverBookings
      .filter((b) => b.status !== 'Cancelled')
      .reduce((acc, b) => acc + (b.pricing?.totalCustomerAmount || b.totalAmount || 0), 0);

  const handleConfirmAssignDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assigningBooking || !selectedDriverForAssign) return;

    const res = await assignDriverToBooking(assigningBooking.id, selectedDriverForAssign, assignNotes);
    if (res.success) {
      toast.success(
        'Driver Assigned',
        `Driver successfully assigned to booking ${assigningBooking.bookingNumber}.`
      );
      setAssigningBooking(null);
      setSelectedDriverForAssign('');
      setSelectedDriverOption(null);
      setAssignNotes('');
      setDriverSearch('');
      setIsDriverDropdownOpen(false);
    } else {
      toast.error('Assignment Failed', res.error || 'Failed to assign driver');
    }
  };

  const handleConfirmCancelBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancellingBooking) return;

    const res = await cancelDriverBooking(cancellingBooking.id, cancelReason);
    if (res.success) {
      toast.info(
        'Booking Cancelled',
        `Booking ${cancellingBooking.bookingNumber} has been cancelled.`
      );
      setCancellingBooking(null);
      setCancelReason('Customer requested cancellation');
    } else {
      toast.error('Cancellation Failed', res.error || 'Failed to cancel booking');
    }
  };

  const columns: Column<DriverBooking>[] = [
    {
      key: 'bookingNumber',
      header: 'Booking ID',
      className: 'w-px whitespace-nowrap',
      render: (b) => (
        <Link
          href={`/admin/driver-bookings/${b.id}`}
          className="font-mono font-bold text-slate-900 hover:text-emerald-700 hover:underline text-xs inline-block whitespace-nowrap"
        >
          {b.bookingNumber}
        </Link>
      ),
    },
    {
      key: 'customerName',
      header: 'Customer',
      className: 'whitespace-nowrap',
      render: (b) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center justify-center font-bold text-xs shrink-0">
            {b.customerName ? b.customerName.charAt(0).toUpperCase() : 'C'}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900 whitespace-nowrap">{b.customerName}</div>
            {b.customerPhone ? (
              <a
                href={`tel:${b.customerPhone}`}
                className="text-xs font-medium text-slate-600 hover:text-emerald-700 hover:underline flex items-center gap-1 transition-colors whitespace-nowrap tabular-nums"
              >
                <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                <span>{b.customerPhone}</span>
              </a>
            ) : b.customerEmail ? (
              <a
                href={`mailto:${b.customerEmail}`}
                className="text-xs font-medium text-slate-600 hover:text-emerald-700 hover:underline inline-block transition-colors whitespace-nowrap"
              >
                {b.customerEmail}
              </a>
            ) : (
              <div className="text-[11px] text-slate-400 whitespace-nowrap">No contact</div>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'bookingType',
      header: 'Type & Vehicle',
      className: 'w-px whitespace-nowrap',
      render: (b) => {
        const isOutstation = b.bookingType?.toLowerCase() === 'outstation';
        return (
          <div className="space-y-1">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold capitalize border shadow-2xs whitespace-nowrap ${isOutstation
                ? 'bg-sky-50 text-sky-800 border-sky-200'
                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${isOutstation ? 'bg-sky-600' : 'bg-emerald-600'
                  }`}
              />
              {b.bookingType}
            </span>
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-800">
              <Car className="w-3.5 h-3.5 text-slate-700 shrink-0" />
              <span>{b.vehicleInfo?.model || 'Customer Vehicle'}</span>
            </div>
          </div>
        );
      },
    },
    {
      key: 'durationHours',
      header: 'Hours',
      className: 'w-px whitespace-nowrap',
      render: (b) => (
        <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 border border-slate-200 text-xs font-bold tabular-nums whitespace-nowrap">
          {b.durationHours}h
        </span>
      ),
    },
    {
      key: 'pickupLocation',
      header: 'Pickup & Destination',
      render: (b) => (
        <div className="max-w-[260px] space-y-1.5">
          <div className="text-xs text-slate-800 font-medium truncate flex items-center gap-1.5" title={b.pickupLocation}>
            <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span className="truncate">{b.pickupLocation}</span>
          </div>
          <div className="text-xs text-slate-600 font-medium truncate flex items-center gap-1.5" title={b.destinationLocation}>
            <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
            <span className="truncate">{b.destinationLocation}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'bookingDate',
      header: 'Date & Time',
      className: 'w-px whitespace-nowrap',
      render: (b) => (
        <div className="flex flex-col gap-0.5 whitespace-nowrap">
          <span className="text-xs font-semibold text-slate-800">{b.bookingDate}</span>
          <span className="text-[11px] text-slate-500 font-medium flex items-center gap-1">
            <Clock className="w-3 h-3 text-slate-400 shrink-0" />
            <span>{b.bookingTime}</span>
          </span>
        </div>
      ),
    },
    {
      key: 'driverName',
      header: 'Assigned Driver',
      className: 'w-px whitespace-nowrap',
      render: (b) =>
        b.driverName ? (
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200 flex items-center justify-center font-bold text-xs shrink-0">
              {b.driverName.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">{b.driverName}</div>
              <div className="text-[11px] text-slate-500 flex items-center gap-1">
                {b.driverPhone ? (
                  <>
                    <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                    <span>{b.driverPhone}</span>
                  </>
                ) : (
                  <span>Rating: ⭐ {b.driverRating || 4.8}</span>
                )}
              </div>
            </div>
          </div>
        ) : b.status === 'Rejected' || b.rawBookingStatus === 'rejected' ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-rose-50 text-rose-700 border border-rose-200 whitespace-nowrap">
            Declined by Driver
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap">
            <Clock className="w-3 h-3 shrink-0" />
            Searching Driver
          </span>
        ),
    },
    {
      key: 'totalAmount',
      header: 'Total Amount',
      className: 'whitespace-nowrap',
      render: (b) => (
        <span className="text-sm font-bold text-slate-900 whitespace-nowrap tabular-nums">
          ₹{(b.pricing?.totalCustomerAmount || b.totalAmount || 0).toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      className: 'w-px whitespace-nowrap',
      render: (b) => (
        <div className="text-center whitespace-nowrap">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold whitespace-nowrap ${b.status === 'Completed'
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : b.status === 'Searching Driver' || b.status === 'Pending'
                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                : b.status === 'Cancelled' || b.status === 'Rejected' || b.rawBookingStatus === 'rejected'
                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                  : 'bg-sky-50 text-sky-700 border border-sky-200'
              }`}
          >
            {b.status}
          </span>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'center',
      render: (b) => (
        <div className="flex items-center justify-center gap-1.5">
          <Link
            href={`/admin/driver-bookings/${b.id}`}
            className="p-1.5 bg-indigo-50 hover:bg-indigo-600 text-indigo-600 hover:text-white rounded-md border border-indigo-200 hover:border-indigo-600 transition-all inline-flex items-center justify-center shadow-2xs active:scale-95"
            title="View Full Booking Details"
          >
            <Eye className="w-4 h-4" />
          </Link>

          {b.status !== 'Cancelled' && b.status !== 'Completed' && (
            <button
              onClick={() => setCancellingBooking(b)}
              className="p-1.5 text-rose-500 hover:bg-rose-50 rounded transition-colors"
              title="Cancel Booking"
            >
              <XCircle className="w-4 h-4" />
            </button>
          )}

          {b.status !== 'Completed' && b.status !== 'Cancelled' && (
            <button
              onClick={() => {
                setAssigningBooking(b);
                const initialId = b.driverId || availableDrivers[0]?.id || '';
                setSelectedDriverForAssign(initialId);
                setSelectedDriverOption(
                  availableDrivers.find((d) => d.id === initialId) || null
                );
                setDriverSearch('');
                setIsDriverDropdownOpen(false);
              }}
              className={`px-2.5 py-1.5 text-[10.5px] font-bold rounded-md border shadow-2xs active:scale-95 transition-all whitespace-nowrap cursor-pointer ${b.driverId
                  ? 'bg-amber-50 hover:bg-amber-600 text-amber-700 hover:text-white border-amber-200 hover:border-amber-600'
                  : 'bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border-emerald-200 hover:border-emerald-600'
                }`}
              title="Assign or Reassign Driver"
            >
              {b.driverId ? 'Reassign' : 'Assign Driver'}
            </button>
          )}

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
        value: totalBookings,
        subtext: 'All Time Dispatches',
        icon: CalendarCheck,
        accentColor: 'emerald',
        valueColor: 'text-slate-900',
      },
      {
        label: 'Active Trips',
        value: activeBookingsCount,
        subtext: 'In Progress & Searching',
        icon: Radio,
        accentColor: 'blue',
        iconColor: 'animate-pulse',
        valueColor: 'text-blue-700',
        subtextColor: 'text-blue-700 font-medium',
      },
      {
        label: 'Completed Trips',
        value: completedBookingsCount,
        subtext: 'Successfully Fulfilled',
        icon: CheckCircle2,
        accentColor: 'emerald',
        valueColor: 'text-emerald-700',
        subtextColor: 'text-emerald-700 font-medium',
      },
      {
        label: 'Total Revenue',
        value: `₹${totalRevenue.toLocaleString('en-IN')}`,
        subtext: 'Booking Customer Charges',
        icon: TrendingUp,
        accentColor: 'indigo',
        valueColor: 'text-indigo-700',
      },
    ];

  return (
    <div className="space-y-6 pb-8">
      {/* 4 Individual Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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

      <DataTable<DriverBooking>
        columns={columns}
        data={driverBookings}
        keyExtractor={(b) => b.id}
        isLoading={isLoading}
        searchPlaceholder="Search booking #, customer, driver, vehicle..."
        serverSearch={true}
        searchValue={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          setCurrentPage(1);
        }}
        emptyMessage={
          isLoading ? 'Loading driver bookings from database...' : 'No driver bookings match the current filter or search criteria.'
        }
        pageSize={PAGE_LIMIT}
        serverPagination={{

          currentPage,
          totalPages: pagination?.totalPages ?? 1,
          totalItems: pagination?.total ?? driverBookings.length,
          onPageChange: (page) => setCurrentPage(page),
        }}
        headerActions={
          <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full sm:w-auto">
            <button
              onClick={() => {
                setCurrentPage(1);
                fetchDriverBookings(
                  {
                    page: 1,
                    limit: PAGE_LIMIT,
                    search: debouncedSearch.trim() || undefined,
                    ...(typeFilter !== 'All' ? { serviceType: typeFilter } : {}),
                    ...(statusFilter !== 'All' ? { status: statusFilter } : {}),
                  },
                  false
                );
                fetchAvailableDrivers();
              }}
              disabled={isLoading}
              className="p-2 border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all disabled:opacity-50 cursor-pointer"
              title="Refresh Bookings"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-primary' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Filter className="w-3.5 h-3.5" /> Type:
            </div>
            <select
              value={typeFilter}
              onChange={(e) => handleTypeFilter(e.target.value as 'All' | 'Local' | 'Outstation')}
              className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="All">All Types</option>
              <option value="Local">Local City</option>
              <option value="Outstation">Outstation</option>
            </select>

            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              Status:
            </div>
            <select
              value={statusFilter}
              onChange={(e) => handleStatusFilter(e.target.value)}
              className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {statuses.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        }
      />

      {/* Manual Driver Assignment Modal */}
      {assigningBooking && (
        <Modal
          isOpen={!!assigningBooking}
          onClose={() => {
            if (!isSubmitting) setAssigningBooking(null);
          }}
          title={`Assign Driver to Booking ${assigningBooking.bookingNumber}`}
          subtitle="Select a verified driver to perform this booking dispatch"
          icon={UserCheck}
          maxWidth="lg"
        >
          <form onSubmit={handleConfirmAssignDriver} className="space-y-4">
            <div className="p-3.5 bg-slate-50/90 border border-slate-200/90 rounded-xl space-y-3 shadow-2xs">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="space-y-1.5 min-w-0">
                  <span className="text-[9.5px] font-bold uppercase tracking-wider text-emerald-800 block">
                    Customer
                  </span>
                  <span className="font-bold text-slate-900 block truncate">
                    {assigningBooking.customerName}
                  </span>
                </div>

                <div className="space-y-1.5 min-w-0">
                  <span className="text-[9.5px] font-bold uppercase tracking-wider text-emerald-800 block">
                    Service Type
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${assigningBooking.bookingType?.toLowerCase() === 'outstation'
                        ? 'bg-sky-50 text-sky-800 border-sky-200'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      }`}
                  >
                    {assigningBooking.bookingType} ({assigningBooking.durationHours}h)
                  </span>
                </div>

                <div className="space-y-1.5 min-w-0">
                  <span className="text-[9.5px] font-bold uppercase tracking-wider text-emerald-800 block">
                    Vehicle
                  </span>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-bold text-slate-800 truncate">
                      {assigningBooking.vehicleInfo?.model || 'Customer Vehicle'}
                    </span>
                    {assigningBooking.vehicleInfo?.plateNumber &&
                      assigningBooking.vehicleInfo.plateNumber !== 'N/A' && (
                        <span className="font-mono text-[10px] font-semibold bg-white border border-slate-200 px-1.5 py-0.5 rounded text-slate-700 shrink-0">
                          {assigningBooking.vehicleInfo.plateNumber}
                        </span>
                      )}
                  </div>
                </div>

                <div className="space-y-1.5 min-w-0">
                  <span className="text-[9.5px] font-bold uppercase tracking-wider text-emerald-800 block">
                    Schedule
                  </span>
                  <span className="font-semibold text-slate-800 block truncate">
                    {assigningBooking.bookingDate} · {assigningBooking.bookingTime}
                  </span>
                </div>
              </div>

              <div className="pt-2.5 border-t border-slate-200/80 space-y-1.5">
                <span className="text-[9.5px] font-bold uppercase tracking-wider text-emerald-800 block">
                  Pickup Location
                </span>
                <div
                  className="flex items-start gap-1.5 text-xs font-medium text-slate-800 leading-snug"
                  title={assigningBooking.pickupLocation}
                >
                  <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span className="line-clamp-2">{assigningBooking.pickupLocation || 'Not specified'}</span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-slate-700 font-semibold text-xs mb-1">
                Select Available Driver <span className="text-rose-500">*</span>
              </label>

              <div ref={driverDropdownRef} className="relative">
                {(() => {
                  const selectedDriver =
                    availableDrivers.find((d) => d.id === selectedDriverForAssign) ||
                    (selectedDriverOption?.id === selectedDriverForAssign
                      ? selectedDriverOption
                      : undefined);

                  return (
                    <>
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={toggleDriverDropdown}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 text-xs bg-white hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary flex items-center justify-between gap-2 text-left cursor-pointer disabled:opacity-50"
                      >
                        {selectedDriver ? (
                          <span className="truncate font-medium">
                            <span className="font-bold text-slate-900">{selectedDriver.name}</span>{' '}
                            <span className="text-slate-500">
                              ({selectedDriver.dutyStatus} • ⭐ {selectedDriver.rating} •{' '}
                              {selectedDriver.phone || 'No phone'})
                            </span>
                          </span>
                        ) : (
                          <span className="text-slate-400">-- Choose Driver --</span>
                        )}
                        <ChevronDown
                          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                            isDriverDropdownOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {isDriverDropdownOpen &&
                        dropdownCoords &&
                        typeof document !== 'undefined' &&
                        createPortal(
                          <div
                            ref={driverMenuRef}
                            style={{
                              position: 'fixed',
                              top: dropdownCoords.top,
                              left: dropdownCoords.left,
                              width: dropdownCoords.width,
                              transform: dropdownCoords.openUpward ? 'translateY(-100%)' : undefined,
                            }}
                            className="z-[70] bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden"
                          >
                            {/* Search Input */}
                            <div className="p-2 border-b border-slate-100 bg-slate-50/70">
                              <div className="relative">
                                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <input
                                  type="text"
                                  autoFocus
                                  value={driverSearch}
                                  onChange={(e) => setDriverSearch(e.target.value)}
                                  placeholder="Search driver by name, phone, or ID..."
                                  className="w-full pl-8 pr-7 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-400"
                                />
                                {driverSearch && (
                                  <button
                                    type="button"
                                    onClick={() => setDriverSearch('')}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* Options List */}
                            <div className="max-h-52 overflow-y-auto divide-y divide-slate-100">
                              {isSearchingDrivers ? (
                                <div className="px-3 py-5 flex items-center justify-center gap-2 text-xs text-slate-500">
                                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                                  <span>Searching drivers...</span>
                                </div>
                              ) : availableDrivers.length === 0 ? (
                                <div className="px-3 py-4 text-center text-xs text-slate-500">
                                  No matching drivers found.
                                </div>
                              ) : (
                                availableDrivers.map((d) => {
                                  const isSelected = d.id === selectedDriverForAssign;
                                  return (
                                    <button
                                      key={d.id}
                                      type="button"
                                      onClick={() => {
                                        setSelectedDriverForAssign(d.id);
                                        setSelectedDriverOption(d);
                                        setIsDriverDropdownOpen(false);
                                      }}
                                      className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                                        isSelected
                                          ? 'bg-emerald-50/80 text-emerald-950'
                                          : 'hover:bg-slate-50 text-slate-800'
                                      }`}
                                    >
                                      <div className="flex items-center gap-2.5 min-w-0">
                                        <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200 flex items-center justify-center font-bold text-[11px] shrink-0">
                                          {d.name ? d.name.charAt(0).toUpperCase() : 'D'}
                                        </div>
                                        <div className="min-w-0">
                                          <div className="font-bold text-slate-900 truncate">
                                            {d.name}
                                          </div>
                                          <div className="text-[11px] text-slate-500 truncate">
                                            ⭐ {d.rating} • {d.phone || 'No phone'}
                                          </div>
                                        </div>
                                      </div>
                                      <div className="flex items-center gap-2 shrink-0">
                                        <span
                                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                            d.dutyStatus === 'Online'
                                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                              : 'bg-rose-50 text-rose-700 border-rose-200'
                                          }`}
                                        >
                                          <span
                                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                              d.dutyStatus === 'Online' ? 'bg-emerald-600' : 'bg-rose-500'
                                            }`}
                                          />
                                          {d.dutyStatus}
                                        </span>
                                        {isSelected && (
                                          <Check className="w-4 h-4 text-emerald-700 shrink-0" />
                                        )}
                                      </div>
                                    </button>
                                  );
                                })
                              )}
                            </div>
                          </div>,
                          document.body
                        )}
                    </>
                  );
                })()}
              </div>

              {availableDrivers.length === 0 && (
                <p className="text-[11px] text-amber-600 mt-1">
                  No verified drivers found. You can add or verify drivers in the Drivers section.
                </p>
              )}
            </div>

            <div>
              <label className="block text-slate-700 font-semibold text-xs mb-1">
                Admin Notes (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Assigned manually after customer phone confirmation"
                value={assignNotes}
                onChange={(e) => setAssignNotes(e.target.value)}
                className="w-full p-2 border border-slate-200 rounded-lg text-slate-800 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-primary"
                disabled={isSubmitting}
              />
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAssigningBooking(null)}
                disabled={isSubmitting}
                className="px-3.5 py-1.5 border border-slate-200 rounded-lg text-slate-600 font-semibold text-xs hover:bg-slate-50 transition-all disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !selectedDriverForAssign}
                className="px-4 py-1.5 bg-primary text-white font-bold rounded-lg text-xs shadow-xs hover:bg-primary-hover active:scale-95 transition-all disabled:opacity-50 flex items-center gap-1.5"
              >
                {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Confirm Assignment
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Cancel Booking Confirmation Modal */}
      {cancellingBooking && (
        <Modal
          isOpen={!!cancellingBooking}
          onClose={() => {
            if (!isSubmitting) setCancellingBooking(null);
          }}
          title={`Cancel Booking ${cancellingBooking.bookingNumber}`}
          subtitle="Are you sure you want to cancel this booking? This will update the status to Cancelled."
          icon={XCircle}
          maxWidth="md"
        >
          <form onSubmit={handleConfirmCancelBooking} className="space-y-4">
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-rose-700 font-semibold">Customer:</span>
                <span className="font-bold text-slate-900">{cancellingBooking.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-rose-700 font-semibold">Pickup Date:</span>
                <span className="font-bold text-slate-900">{cancellingBooking.bookingDate} {cancellingBooking.bookingTime}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-rose-700 font-semibold">Total Amount:</span>
                <span className="font-bold text-slate-900">₹{(cancellingBooking.pricing?.totalCustomerAmount || cancellingBooking.totalAmount || 0).toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div>
              <label className="block text-slate-700 font-semibold text-xs mb-1">
                Cancellation Reason <span className="text-rose-500">*</span>
              </label>
              <select
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="w-full p-2 border border-slate-200 rounded-lg text-slate-800 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-primary mb-2"
                disabled={isSubmitting}
              >
                <option value="Customer requested cancellation">Customer requested cancellation</option>
                <option value="Driver not available">Driver not available in service area</option>
                <option value="Customer vehicle issues">Customer vehicle inspection failed or breakdown</option>
                <option value="Duplicate booking">Duplicate booking created</option>
                <option value="Payment verification failed">Payment verification failed</option>
                <option value="Custom">Other (Custom Reason)</option>
              </select>

              {cancelReason === 'Custom' && (
                <input
                  type="text"
                  required
                  placeholder="Enter specific cancellation reason..."
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg text-slate-800 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-primary"
                  disabled={isSubmitting}
                />
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancellingBooking(null)}
                disabled={isSubmitting}
                className="px-3.5 py-1.5 border border-slate-200 rounded-lg text-slate-600 font-semibold text-xs hover:bg-slate-50 transition-all disabled:opacity-50"
              >
                Keep Booking
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-xs shadow-xs active:scale-95 transition-all disabled:opacity-50 flex items-center gap-1.5"
              >
                {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Confirm Cancel Booking
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

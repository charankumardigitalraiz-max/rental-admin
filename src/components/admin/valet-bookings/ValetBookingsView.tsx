'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useValetBookingStore } from '@/store/useValetBookingStore';
import { ValetBooking, ValetBookingStatus } from '@/types';
import Modal from '@/components/ui/Modal';
import DataTable, { Column } from '@/components/ui/DataTable';
import MetricCard from '@/components/ui/MetricCard';
import { useToast } from '@/context/ToastContext';
import {
  Building2,
  Filter,
  UserCheck,
  Plus,
  Eye,
  UserPlus,
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Phone,
  Mail,
  Users,
  DollarSign,
  TrendingUp,
} from 'lucide-react';

export default function ValetBookingsView() {
  const { toast } = useToast();
  const {
    valetBookings,
    selectedValetBooking,
    counts,
    pagination,
    isLoading,
    availableStaff,
    fetchValetBookings,
    fetchAvailableStaff,
    updateValetBookingStatus,
    assignStaffToBooking,
    removeStaffFromBooking,
    setSelectedValetBooking,
  } = useValetBookingStore();

  // Dynamic Filters, Search & Pagination
  const [statusFilter, setStatusFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Modals & Assignments
  const [viewingBooking, setViewingBooking] = useState<ValetBooking | null>(null);
  const [assigningBooking, setAssigningBooking] = useState<ValetBooking | null>(null);
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const statuses = ['All', 'Pending', 'In Progress', 'Completed', 'Cancelled'];

  // Debounce search query to prevent excessive backend queries (300ms)
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Re-fetch bookings from backend whenever status filter, page, or search query changes
  useEffect(() => {
    fetchValetBookings({
      page: currentPage,
      limit: 10,
      status: statusFilter !== 'All' ? statusFilter : undefined,
      search: debouncedSearch.trim() || undefined,
    });
  }, [currentPage, statusFilter, debouncedSearch, fetchValetBookings]);

  // Load active valet staff roster from backend
  useEffect(() => {
    fetchAvailableStaff();
  }, [fetchAvailableStaff]);

  const handleStatusChange = (newStatus: string) => {
    setStatusFilter(newStatus);
    setCurrentPage(1);
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const [res] = await Promise.all([
        fetchValetBookings({
          page: currentPage,
          limit: 10,
          status: statusFilter !== 'All' ? statusFilter : undefined,
          search: debouncedSearch.trim() || undefined,
        }),
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]);
      if (res?.success) {
        toast.success('Bookings Refreshed', 'Latest valet bookings loaded.');
      } else {
        toast.error('Refresh Failed', res?.error || 'Failed to refresh bookings.');
      }
    } catch (err: any) {
      toast.error('Refresh Failed', err.message || 'Network error.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const isTableLoading = isLoading || isRefreshing;

  // Dynamic counts: directly driven by API counts, or computed from valetBookings as fallback
  const totalCount = counts?.total ?? valetBookings.length;
  const pendingCount =
    counts != null
      ? (counts.newRequests ?? 0) + (counts.pendingAssignment ?? 0)
      : valetBookings.filter(
        (b) =>
          b.status === 'New Request' ||
          b.status === 'Pending Assignment' ||
          b.status === 'Partially Assigned' ||
          (b.status as string) === 'Pending'
      ).length;
  const inProgressCount =
    counts != null
      ? (counts.inProgress ?? 0)
      : valetBookings.filter((b) => b.status === 'In Progress' || b.status === 'Fully Assigned').length;
  const completedCount =
    counts != null
      ? (counts.completed ?? 0)
      : valetBookings.filter((b) => b.status === 'Completed').length;
  const cancelledCount =
    counts != null
      ? (counts.cancelled ?? 0)
      : valetBookings.filter((b) => b.status === 'Cancelled').length;

  const getStatusCount = (st: string) => {
    if (st === 'All') return totalCount;
    if (st === 'Pending') return pendingCount;
    if (st === 'In Progress') return inProgressCount;
    if (st === 'Completed') return completedCount;
    if (st === 'Cancelled') return cancelledCount;
    return 0;
  };

  // Filtered List (instant zero-delay client-side pass)
  const filteredValetBookings = valetBookings.filter((v) => {
    if (statusFilter !== 'All') {
      if (statusFilter === 'Pending') {
        const isPending =
          v.status === 'New Request' ||
          v.status === 'Pending Assignment' ||
          v.status === 'Partially Assigned' ||
          (v.status as string) === 'Pending';
        if (!isPending) return false;
      } else if (statusFilter === 'In Progress') {
        if (v.status !== 'In Progress' && v.status !== 'Fully Assigned') return false;
      } else if (v.status !== statusFilter) {
        return false;
      }
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matches =
        v.bookingNumber?.toLowerCase().includes(q) ||
        v.customerName?.toLowerCase().includes(q) ||
        v.customerPhone?.toLowerCase().includes(q) ||
        v.customerEmail?.toLowerCase().includes(q) ||
        v.eventName?.toLowerCase().includes(q) ||
        v.eventType?.toLowerCase().includes(q) ||
        v.venue?.toLowerCase().includes(q) ||
        v.venueAddress?.toLowerCase().includes(q);
      if (!matches) return false;
    }

    return true;
  });

  const availableStaffList = availableStaff.filter(
    (s) => s.status === 'Available' || s.status === 'Assigned' || s.status === 'On Duty'
  );

  // Status Updater
  const handleUpdateStatus = async (bookingId: string, newStatus: ValetBookingStatus) => {
    if (newStatus === 'In Progress') {
      const targetBooking =
        (viewingBooking?.id === bookingId ? viewingBooking : null) ||
        valetBookings.find((b) => b.id === bookingId);
      const staffCount = targetBooking?.assignedStaffIds?.length || 0;
      if (staffCount === 0) {
        toast.warning(
          'Staff Allocation Required',
          'Please allocate at least one valet attendant before starting this event'
        );
        return;
      }
    }

    const success = await updateValetBookingStatus(bookingId, newStatus);
    if (success) {
      if (viewingBooking?.id === bookingId) {
        setViewingBooking((prev) => (prev ? { ...prev, status: newStatus } : null));
      }
      toast.success('Status Updated', `Event marked as ${newStatus}`);
    } else {
      toast.error('Update Failed', 'Could not update status');
    }
  };

  // Staff Assignment
  const handleAssignStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assigningBooking || !selectedStaffId) return;

    const staffMember = availableStaff.find((s) => s.id === selectedStaffId);
    const staffName = staffMember?.name || 'Valet Staff';

    const success = await assignStaffToBooking(assigningBooking.id, selectedStaffId);
    if (success) {
      // Synchronize modal state
      const updatedIds = [...assigningBooking.assignedStaffIds, selectedStaffId];
      const updatedNames = [...assigningBooking.assignedStaffNames, staffName];
      const newStatus: ValetBookingStatus =
        updatedIds.length >= assigningBooking.requiredStaffCount
          ? 'Fully Assigned'
          : 'Partially Assigned';

      setAssigningBooking((prev) =>
        prev
          ? {
            ...prev,
            assignedStaffIds: updatedIds,
            assignedStaffNames: updatedNames,
            status: newStatus,
          }
          : null
      );

      if (viewingBooking?.id === assigningBooking.id) {
        setViewingBooking((prev) =>
          prev
            ? {
              ...prev,
              assignedStaffIds: updatedIds,
              assignedStaffNames: updatedNames,
              status: newStatus,
            }
            : null
        );
      }

      setSelectedStaffId('');
      toast.success('Staff Allocated', `${staffName} assigned to ${assigningBooking.eventName}`);
    } else {
      toast.error('Assignment Failed', 'Could not assign staff member');
    }
  };

  // Staff Removal
  const handleRemoveStaff = async (bookingId: string, staffId: string) => {
    const success = await removeStaffFromBooking(bookingId, staffId);
    if (success) {
      const booking = valetBookings.find((b) => b.id === bookingId);
      if (booking) {
        const staffIdx = booking.assignedStaffIds.indexOf(staffId);
        const updatedIds = booking.assignedStaffIds.filter((id) => id !== staffId);
        const updatedNames = booking.assignedStaffNames.filter((_, idx) => idx !== staffIdx);
        const newStatus: ValetBookingStatus =
          updatedIds.length === 0 ? 'Pending Assignment' : 'Partially Assigned';

        if (assigningBooking?.id === bookingId) {
          setAssigningBooking((prev) =>
            prev
              ? {
                ...prev,
                assignedStaffIds: updatedIds,
                assignedStaffNames: updatedNames,
                status: newStatus,
              }
              : null
          );
        }

        if (viewingBooking?.id === bookingId) {
          setViewingBooking((prev) =>
            prev
              ? {
                ...prev,
                assignedStaffIds: updatedIds,
                assignedStaffNames: updatedNames,
                status: newStatus,
              }
              : null
          );
        }
      }
      toast.info('Staff Removed', 'Valet staff removed from this event');
    } else {
      toast.error('Removal Failed', 'Could not remove staff member');
    }
  };

  const getInitials = (name?: string) => {
    if (!name) return 'C';
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('');
  };

  // Columns for DataTable
  const columns: Column<ValetBooking>[] = [
    {
      key: 'bookingNumber',
      header: 'Booking',
      className: 'w-px whitespace-nowrap',
      render: (v) => (
        <div>
          <Link
            href={`/admin/valet-bookings/${v.id}`}
            className="font-semibold text-[#111827] transition-colors hover:text-[#6366f1] inline-block whitespace-nowrap"
          >
            {v.bookingNumber}
          </Link>
          <p className="text-xs text-[#6b7280] mt-0.5 whitespace-nowrap">
            {v.eventDate} · {v.startTime}
          </p>
        </div>
      ),
    },
    {
      key: 'eventName',
      header: 'Event',
      className: 'min-w-[160px] max-w-[200px]',
      render: (v) => (
        <div className="space-y-1">
          <p
            className="font-medium text-[#111827] text-sm leading-snug line-clamp-1"
            title={v.eventName}
          >
            {v.eventName}
          </p>
          <span className="inline-flex items-center rounded-full bg-[#6366f1]/10 px-2.5 py-0.5 text-xs font-medium text-[#6366f1] whitespace-nowrap">
            {v.eventType}
          </span>
        </div>
      ),
    },
    {
      key: 'customerName',
      header: 'Customer',
      className: 'w-px whitespace-nowrap',
      render: (v) => (
        <div className="flex items-center gap-2 whitespace-nowrap">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-blue-600 text-xs font-semibold text-white">
            {getInitials(v.customerName)}
          </div>
          <div className="min-w-0">
            <p className="truncate font-medium text-[#111827]">
              {v.customerName}
            </p>
            {v.customerPhone ? (
              <a
                href={`tel:${v.customerPhone}`}
                className="truncate block text-xs text-[#6b7280] hover:text-[#6366f1] transition-colors tabular-nums"
              >
                {v.customerPhone}
              </a>
            ) : (
              <p className="text-xs text-[#6b7280]/70">No phone</p>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'venue',
      header: 'Venue & Schedule',
      render: (v) => (
        <div className="max-w-[230px] space-y-1">
          <div
            className="text-xs text-[#111827] truncate flex items-center gap-1.5"
            title={v.venue}
          >
            <MapPin className="w-3.5 h-3.5 text-[#10b981] shrink-0" />
            <span className="truncate">{v.venue}</span>
          </div>
          <p className="text-xs text-[#6b7280] whitespace-nowrap">
            {v.startTime} – {v.endTime}
          </p>
        </div>
      ),
    },
    {
      key: 'staffReq',
      header: 'Staff Roster',
      className: 'w-px whitespace-nowrap',
      render: (v) => {
        const assignedCount = v.assignedStaffIds.length;
        const remaining = v.requiredStaffCount - assignedCount;
        const isComplete = remaining <= 0;
        return (
          <div className="space-y-0.5 whitespace-nowrap">
            <p className="text-sm font-medium text-[#111827] tabular-nums">
              {assignedCount} / {v.requiredStaffCount}
            </p>
            {isComplete ? (
              <span className="text-xs text-[#10b981] font-medium">Fully Staffed</span>
            ) : (
              <span className="text-xs text-[#f59e0b] font-medium">
                Needs {remaining} more
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'totalAmount',
      header: 'Total',
      className: 'w-px whitespace-nowrap',
      render: (v) => (
        <div className="space-y-0.5 whitespace-nowrap">
          <p className="font-semibold text-[#111827] tabular-nums">
            ₹{v.pricing.totalAmount.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#6b7280] tabular-nums">
            Payout: ₹{v.pricing.staffPayoutTotal.toLocaleString('en-IN')}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      className: 'w-px whitespace-nowrap',
      render: (v) => {
        let badgeStyle = 'bg-[#f3f4f6] text-[#374151]';
        if (v.status === 'Fully Assigned' || v.status === 'In Progress') {
          badgeStyle = 'bg-[#10b981]/10 text-[#10b981]';
        } else if (
          v.status === 'Partially Assigned' ||
          v.status === 'New Request' ||
          (v.status as string) === 'Pending Assignment'
        ) {
          badgeStyle = 'bg-[#f59e0b]/10 text-[#f59e0b]';
        } else if (v.status === 'Completed') {
          badgeStyle = 'bg-[#3b82f6]/10 text-[#3b82f6]';
        } else if (v.status === 'Cancelled') {
          badgeStyle = 'bg-[#ef4444]/10 text-[#ef4444]';
        }

        return (
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${badgeStyle}`}
          >
            {v.status}
          </span>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      className: 'w-px whitespace-nowrap',
      render: (v) => (
        <div className="flex items-center justify-end gap-1">
          <Link
            href={`/admin/valet-bookings/${v.id}`}
            className="flex h-8 w-8 items-center justify-center rounded-md bg-[#023526]/10 text-[#023526] transition-colors hover:bg-[#023526]/20 cursor-pointer"
            title="View Full Event Details"
            aria-label="View event"
          >
            <Eye className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => setAssigningBooking(v)}
            className="ml-1 px-2.5 py-1 bg-[#6366f1]/10 hover:bg-[#6366f1]/20 text-[#6366f1] text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1"
            title="Allocate Staff to Event"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>
              Staff ({v.assignedStaffIds?.length || 0}/{v.requiredStaffCount})
            </span>
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* 4 Interactive Dynamic Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Total Event Bookings"
          value={totalCount}
          icon={Building2}
          accentColor="indigo"
          valueColor="text-[#111827]"
          active={statusFilter === 'All'}
          onClick={() => handleStatusChange('All')}
        />
        <MetricCard
          label="Pending Allocation"
          value={pendingCount}
          icon={Clock}
          accentColor="amber"
          valueColor="text-[#111827]"
          active={statusFilter === 'Pending'}
          onClick={() => handleStatusChange('Pending')}
        />
        <MetricCard
          label="Active / Fully Staffed"
          value={inProgressCount}
          icon={UserCheck}
          accentColor="emerald"
          valueColor="text-[#111827]"
          active={statusFilter === 'In Progress'}
          onClick={() => handleStatusChange('In Progress')}
        />
        <MetricCard
          label="Completed Events"
          value={completedCount}
          icon={CheckCircle2}
          accentColor="blue"
          valueColor="text-[#111827]"
          active={statusFilter === 'Completed'}
          onClick={() => handleStatusChange('Completed')}
        />
      </div>

      {/* Main Table Card */}
      <div>
        <DataTable<ValetBooking>
          columns={columns}
          data={valetBookings}
          isLoading={isTableLoading}
          keyExtractor={(v) => v.id}
          pageSize={10}
          searchPlaceholder="Search by booking ref, event name, customer, phone, venue..."
          serverSearch={true}
          searchValue={searchQuery}
          onSearchChange={(val) => {
            setSearchQuery(val);
            setCurrentPage(1);
          }}
          emptyMessage="No valet event bookings found matching your search or filter."
          serverPagination={{
            currentPage,
            totalPages: pagination?.totalPages ?? 1,
            totalItems: pagination?.total ?? valetBookings.length,
            onPageChange: (page) => setCurrentPage(page),
          }}
          headerActions={
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-[#6b7280]" />
                <select
                  value={statusFilter}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  className="h-9 text-sm bg-white border border-[#e5e7eb] rounded-lg px-3 font-medium text-[#111827] hover:border-[#d1d5db] focus:outline-none focus:ring-2 focus:ring-[#6366f1] transition-colors cursor-pointer"
                >
                  {statuses.map((st) => (
                    <option key={st} value={st}>
                      {st === 'All' ? 'All Statuses' : st} ({getStatusCount(st)})
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleRefresh}
                disabled={isTableLoading}
                className="h-9 px-3 bg-white border border-[#e5e7eb] hover:bg-[#f3f4f6] text-[#374151] hover:text-[#111827] text-sm font-medium rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                title="Refresh Bookings"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isTableLoading ? 'animate-spin text-[#6366f1]' : 'text-[#6b7280]'}`}
                />
                <span>{isTableLoading ? 'Refreshing...' : 'Refresh'}</span>
              </button>
            </div>
          }
        />
      </div>

      {/* ===================================================================== */}
      {/* MODAL 1: VIEW FULL EVENT DETAILS                                      */}
      {/* ===================================================================== */}
      {viewingBooking && (
        <Modal
          isOpen={!!viewingBooking}
          onClose={() => setViewingBooking(null)}
          title={viewingBooking.eventName}
          subtitle={`Booking Reference: ${viewingBooking.bookingNumber} • ${viewingBooking.eventType}`}
          icon={Building2}
          maxWidth="2xl"
        >
          <div className="space-y-5 text-xs">
            {/* Quick Status Bar */}
            <div className="p-3 bg-slate-50 border border-slate-200/90 rounded-xl flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-slate-600">Current Status:</span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#023526] text-white">
                  {viewingBooking.status}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {viewingBooking.status !== 'In Progress' && viewingBooking.status !== 'Completed' && (
                  <button
                    type="button"
                    disabled={(viewingBooking.assignedStaffIds?.length || 0) === 0}
                    onClick={() => handleUpdateStatus(viewingBooking.id, 'In Progress')}
                    className={`px-2.5 py-1 font-bold rounded-lg transition-colors text-[10.5px] ${(viewingBooking.assignedStaffIds?.length || 0) > 0
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                      : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed opacity-60'
                      }`}
                    title={
                      (viewingBooking.assignedStaffIds?.length || 0) > 0
                        ? 'Start Event Operations'
                        : 'Allocate staff before starting this event'
                    }
                  >
                    Start Event
                  </button>
                )}
                {viewingBooking.status !== 'Completed' && (
                  <button
                    type="button"
                    onClick={() => handleUpdateStatus(viewingBooking.id, 'Completed')}
                    className="px-2.5 py-1 bg-sky-700 hover:bg-sky-800 text-white font-bold rounded-lg transition-colors cursor-pointer text-[10.5px]"
                  >
                    Mark Fulfilled ✓
                  </button>
                )}
                {viewingBooking.status !== 'Cancelled' && (
                  <button
                    type="button"
                    onClick={() => handleUpdateStatus(viewingBooking.id, 'Cancelled')}
                    className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold rounded-lg transition-colors cursor-pointer text-[10.5px]"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>

            {/* Event Schedule & Venue */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-slate-500" /> Event Timing & Duration
                </span>
                <div className="font-bold text-sm text-slate-900">{viewingBooking.eventDate}</div>
                <div className="text-slate-600 font-medium">
                  {viewingBooking.startTime} to {viewingBooking.endTime} ({viewingBooking.durationHours} hours)
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-emerald-600" /> Venue & Destination
                </span>
                <div className="font-bold text-sm text-slate-900">{viewingBooking.venue}</div>
                <div className="text-slate-500 line-clamp-2">{viewingBooking.venueAddress}</div>
              </div>
            </div>

            {/* Customer Details */}
            <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Client / Organizer Contact
              </span>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-slate-900 text-xs">{viewingBooking.customerName}</div>
                  <div className="text-slate-500 flex items-center gap-1.5 mt-0.5">
                    <Phone className="w-3 h-3 text-slate-400" /> {viewingBooking.customerPhone}
                    {viewingBooking.customerEmail && (
                      <>
                        <span className="text-slate-300">•</span>
                        <Mail className="w-3 h-3 text-slate-400" /> {viewingBooking.customerEmail}
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Staff Allocation Roster */}
            <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Assigned Valet Staff ({viewingBooking.assignedStaffIds.length} /{' '}
                  {viewingBooking.requiredStaffCount} Required)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setAssigningBooking(viewingBooking);
                  }}
                  className="px-2.5 py-1 bg-[#023526] text-white rounded-lg text-[10.5px] font-bold flex items-center gap-1 hover:bg-[#034431] cursor-pointer"
                >
                  <UserPlus className="w-3 h-3" /> Manage Allocation
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {viewingBooking.assignedStaffIds.length === 0 ? (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-xs font-medium w-full flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                    No valet staff assigned to this event yet. Click &quot;Manage Allocation&quot; to assign attendants.
                  </div>
                ) : (
                  viewingBooking.assignedStaffIds.map((staffId, idx) => (
                    <div
                      key={staffId}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50"
                    >
                      <div className="w-6 h-6 rounded-full bg-emerald-100 text-[#023526] font-bold flex items-center justify-center text-[10px]">
                        ✓
                      </div>
                      <span className="font-bold text-slate-800 text-xs">
                        {viewingBooking.assignedStaffNames[idx] || `Valet Staff ${idx + 1}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveStaff(viewingBooking.id, staffId)}
                        className="text-slate-400 hover:text-rose-600 text-xs font-bold transition-colors ml-1 cursor-pointer"
                        title="Remove Staff"
                      >
                        ✕
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Financial Overview */}
            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Financial Split & Margins
              </span>
              <div className="grid grid-cols-3 gap-2 text-center pt-1">
                <div className="p-2 bg-white rounded-lg border border-slate-200">
                  <span className="text-[10px] text-slate-400 font-semibold block">Customer Tariff</span>
                  <span className="text-base font-bold text-slate-900">
                    ₹{viewingBooking.pricing.totalAmount.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="p-2 bg-white rounded-lg border border-slate-200">
                  <span className="text-[10px] text-emerald-700 font-semibold block">Staff Payout</span>
                  <span className="text-base font-bold text-emerald-700">
                    ₹{viewingBooking.pricing.staffPayoutTotal.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="p-2 bg-white rounded-lg border border-slate-200">
                  <span className="text-[10px] text-amber-700 font-semibold block">Platform Margin</span>
                  <span className="text-base font-bold text-amber-700">
                    ₹{viewingBooking.pricing.platformCommission.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setViewingBooking(null)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Close Details
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ===================================================================== */}
      {/* MODAL 2: ALLOCATE VALET STAFF TO EVENT                                */}
      {/* ===================================================================== */}
      {assigningBooking && (
        <Modal
          isOpen={!!assigningBooking}
          onClose={() => setAssigningBooking(null)}
          title={`Allocate Valet Staff to ${assigningBooking.eventName}`}
          subtitle={`Venue: ${assigningBooking.venue} • Required Staff: ${assigningBooking.requiredStaffCount}`}
          icon={UserCheck}
          maxWidth="lg"
        >
          <div className="space-y-4 text-xs">
            {/* Current Roster */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <span className="text-[10px] font-bold uppercase text-slate-500 block">
                Currently Assigned ({assigningBooking.assignedStaffNames.length} /{' '}
                {assigningBooking.requiredStaffCount}):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {assigningBooking.assignedStaffIds.length === 0 ? (
                  <span className="text-amber-700 font-semibold italic text-xs">
                    No valet staff assigned yet.
                  </span>
                ) : (
                  assigningBooking.assignedStaffIds.map((staffId, idx) => (
                    <span
                      key={staffId}
                      className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg font-bold text-slate-800 flex items-center gap-1.5 shadow-2xs"
                    >
                      {assigningBooking.assignedStaffNames[idx] || `Valet Staff ${idx + 1}`}
                      <button
                        type="button"
                        onClick={() => handleRemoveStaff(assigningBooking.id, staffId)}
                        className="text-rose-500 hover:text-rose-700 font-bold text-xs ml-1 cursor-pointer"
                        title="Remove Staff"
                      >
                        ✕
                      </button>
                    </span>
                  ))
                )}
              </div>
            </div>

            {/* Allocation Form */}
            {assigningBooking.assignedStaffIds.length < assigningBooking.requiredStaffCount ? (
              <form onSubmit={handleAssignStaff} className="space-y-3 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1 text-xs">
                    Select Available Valet Attendant
                  </label>
                  <select
                    value={selectedStaffId}
                    onChange={(e) => setSelectedStaffId(e.target.value)}
                    className="w-full p-2.5 border border-slate-200 rounded-xl text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-[#023526] text-xs font-semibold cursor-pointer"
                    required
                  >
                    <option value="">-- Choose Valet Staff Member --</option>
                    {availableStaffList
                      .filter((s) => !assigningBooking.assignedStaffIds.includes(s.id))
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.location} • {s.experienceYears} yrs exp • ⭐ {s.rating})
                        </option>
                      ))}
                  </select>
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#023526] hover:bg-[#034431] text-white font-bold rounded-xl text-xs shadow-2xs transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" /> Allocate to Event
                  </button>
                </div>
              </form>
            ) : (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                This event has fulfilled its required staff quota of {assigningBooking.requiredStaffCount} attendants!
              </div>
            )}

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setAssigningBooking(null)}
                className="px-4 py-2 bg-slate-900 text-white font-bold rounded-xl text-xs cursor-pointer hover:bg-slate-800"
              >
                Done
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

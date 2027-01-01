'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useDashboardStore } from '@/store/useDashboardStore';
import { useToast } from '@/context/ToastContext';
import DataTable, { Column } from '@/components/ui/DataTable';
import MetricCard, { MetricAccentColor } from '@/components/ui/MetricCard';
import GradientCard, { GradientVariant } from '@/components/ui/GradientCard';
import { DriverBooking, DriverSubscription } from '@/types';
import {
  CalendarCheck,
  Car,
  Users,
  Award,
  DollarSign,
  Building2,
  Clock,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Radio,
  ArrowUpRight,
  TrendingUp,
  ShieldAlert,
  Eye,
  RefreshCw,
} from 'lucide-react';

export default function DashboardView() {
  const { toast } = useToast();
  const { data, isLoading, error, fetchDashboardData } = useDashboardStore();
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const [res] = await Promise.all([
        fetchDashboardData(false),
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]);
      if (res?.success) {
        toast.success('Dashboard Refreshed', 'Live metrics and operations are up to date.');
      } else if (res?.error) {
        toast.error('Refresh Failed', res.error);
      }
    } catch (err: any) {
      toast.error('Refresh Failed', err.message || 'Network error.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const isScreenLoading = isLoading || isRefreshing;

  const stats = data?.stats;
  const recentDriverBookings = data?.recentDriverBookings || [];
  const expiredOrExpiringSubscriptions = data?.expiredOrExpiringSubscriptions || [];

  // Metrics from unified API
  const totalBookings = stats?.totalBookings ?? 0;
  const totalDriverBookings = stats?.totalDriverBookings ?? 0;
  const totalDtoDBookings = stats?.totalDtoDBookings ?? 0;
  const activeDtoDBookings = stats?.activeDtoDBookings ?? 0;
  const completedDtoDBookings = stats?.completedDtoDBookings ?? 0;
  const totalValetBookings = stats?.totalValetBookings ?? 0;
  const completedValetBookings = stats?.completedValetBookings ?? 0;
  const activeValetBookings = stats?.activeValetBookings ?? 0;
  const availableValetStaffCount = stats?.availableValetStaffCount ?? 0;
  const assignedValetStaffCount = stats?.assignedValetStaffCount ?? 0;

  const activeDriverTrips = stats?.activeDriverTrips ?? 0;
  const localDriverBookings = stats?.localDriverBookings ?? 0;
  const outstationDriverBookings = stats?.outstationDriverBookings ?? 0;

  const activeDriversCount = stats?.activeDriversCount ?? 0;
  const availableDriversCount = stats?.availableDriversCount ?? 0;
  const busyDriversCount = stats?.busyDriversCount ?? 0;

  const totalGrossRevenue = stats?.totalGrossRevenue ?? 0;
  const totalPlatformCommission = stats?.totalPlatformCommission ?? 0;
  const totalBookingCollection = stats?.totalBookingCollection ?? totalGrossRevenue;
  const totalDriverBookingCollection = stats?.totalDriverBookingCollection ?? 0;
  const totalValetBookingCollection = stats?.totalValetBookingCollection ?? 0;
  const totalDtoDBookingCollection = stats?.totalDtoDBookingCollection ?? 0;
  const revenueGrowthText = stats?.revenueGrowthText ?? '+16.4% this month';

  const activeSubscribedDrivers = stats?.activeSubscribedDrivers ?? 0;
  const expiringSoonSubscribedDrivers = stats?.expiringSoonSubscribedDrivers ?? 0;
  const expiredSubscribedDrivers = stats?.expiredSubscribedDrivers ?? 0;
  const totalSubscriptions = stats?.totalSubscriptions ?? 0;

  interface MetricCardItem {
    id: string;
    label: string;
    labelColor?: string;
    value: string | number;
    subtext: string;
    subtextColor?: string;
    icon: any;
    iconColor: string;
    accentColor: MetricAccentColor;
    valueColor?: string;
    href?: string;
  }

  // 1. Booking Counts & Volume
  const countMetrics: MetricCardItem[] = [
    {
      id: 'total-bookings',
      label: 'Total Bookings',
      value: totalBookings,
      subtext: `${totalDriverBookings} Driver • ${totalDtoDBookings} D-to-D • ${totalValetBookings} Valet`,
      subtextColor: 'text-[#6b7280] font-medium',
      icon: CalendarCheck,
      iconColor: 'text-[#10b981]',
      accentColor: 'emerald',
      valueColor: 'text-[#111827]',
      href: '/admin/driver-bookings',
    },
    {
      id: 'driver-bookings',
      label: 'Driver Bookings',
      value: totalDriverBookings,
      subtext: `${localDriverBookings} Local • ${outstationDriverBookings} Outstation`,
      subtextColor: 'text-[#6b7280] font-medium',
      icon: Car,
      iconColor: 'text-[#3b82f6]',
      accentColor: 'blue',
      valueColor: 'text-[#111827]',
      href: '/admin/driver-bookings',
    },
    {
      id: 'd-to-d-bookings',
      label: 'Driver To Driver Bookings',
      value: totalDtoDBookings,
      subtext: `${activeDtoDBookings} Active • ${completedDtoDBookings} Completed`,
      subtextColor: 'text-[#6b7280] font-medium',
      icon: Users,
      iconColor: 'text-[#6366f1]',
      accentColor: 'indigo',
      valueColor: 'text-[#111827]',
      href: '/admin/d-to-d-bookings',
    },
    {
      id: 'valet-bookings',
      label: 'Valet Bookings',
      value: totalValetBookings,
      subtext: `${completedValetBookings} Completed • ${assignedValetStaffCount} Assigned`,
      subtextColor: 'text-[#6b7280] font-medium',
      icon: Building2,
      iconColor: 'text-[#8b5cf6]',
      accentColor: 'purple',
      valueColor: 'text-[#111827]',
      href: '/admin/valet-bookings',
    },
  ];

  // 2. Booking Collections & Revenue Section
  const collectionMetrics: MetricCardItem[] = [
    {
      id: 'total-collection',
      label: 'All Bookings Collection',
      value: `₹${Math.round(totalBookingCollection).toLocaleString('en-IN')}`,
      subtext: ``,
      icon: DollarSign,
      iconColor: 'text-indigo-700',
      accentColor: 'indigo',
      valueColor: 'text-[#111827]',
      href: '/admin/transactions',
    },
    {
      id: 'driver-collection',
      label: 'Driver Bookings Collection',
      value: `₹${Math.round(totalDriverBookingCollection).toLocaleString('en-IN')}`,
      subtext: ``,
      icon: Car,
      iconColor: 'text-emerald-700',
      accentColor: 'emerald',
      valueColor: 'text-[#111827]',
      href: '/admin/driver-bookings',
    },
    {
      id: 'valet-collection',
      label: 'Valet Bookings Collection',
      value: `₹${Math.round(totalValetBookingCollection).toLocaleString('en-IN')}`,
      subtext: ``,
      icon: Building2,
      iconColor: 'text-purple-700',
      accentColor: 'purple',
      valueColor: 'text-[#111827]',
      href: '/admin/valet-bookings',
    },
    {
      id: 'net-revenue',
      label: 'Platform Net Revenue',
      value: `₹${Math.round(totalPlatformCommission).toLocaleString('en-IN')}`,
      subtext: '',
      icon: TrendingUp,
      iconColor: 'text-emerald-700',
      accentColor: 'emerald',
      valueColor: 'text-[#111827]',
      href: '/admin/transactions',
    },
  ];

  // 3. Active & Live Operations Section
  const activeMetrics: MetricCardItem[] = [
    {
      id: 'drivers-online',
      label: 'Total Drivers Online',
      value: availableDriversCount,
      subtext: ``,
      icon: Car,
      iconColor: 'text-amber-700',
      accentColor: 'amber',
      valueColor: 'text-amber-700',
      href: '/admin/drivers',
    },
    {
      id: 'valet-staff-duty',
      label: 'Total Valet Staff In Duty',
      value: assignedValetStaffCount,
      subtext: ``,
      icon: Building2,
      iconColor: 'text-purple-700',
      accentColor: 'purple',
      valueColor: 'text-purple-700',
      href: '/admin/valet-staff',
    },
    {
      id: 'active-trips',
      label: 'Active Driver Trips',
      value: activeDriverTrips,
      subtext: ``,
      icon: Radio,
      iconColor: 'text-emerald-700 animate-pulse',
      accentColor: 'emerald',
      valueColor: 'text-emerald-700',
      href: '/admin/live-operations',
    },
    {
      id: 'active-valet-bookings',
      label: 'Active Valet Bookings',
      value: activeValetBookings,
      subtext: ``,
      icon: Building2,
      iconColor: 'text-purple-700 animate-pulse',
      accentColor: 'purple',
      valueColor: 'text-purple-700',
      href: '/admin/valet-bookings',
    },
  ];

  const getInitials = (name?: string) => {
    if (!name) return 'U';
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('');
  };

  const recentBookingColumns: Column<DriverBooking>[] = [
    {
      key: 'bookingNumber',
      header: 'Booking',
      render: (b) => (
        <div>
          <Link
            href={`/admin/driver-bookings/${b.id}`}
            className="font-semibold text-[#111827] transition-colors hover:text-[#6366f1]"
          >
            {b.bookingNumber}
          </Link>
          <p className="text-xs text-[#6b7280] mt-0.5">
            {b.bookingType} · {b.durationHours}h
          </p>
        </div>
      ),
    },
    {
      key: 'customerName',
      header: 'Customer',
      render: (b) => (
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-blue-600 text-xs font-semibold text-white">
            {getInitials(b.customerName)}
          </div>
          <div className="min-w-0">
            <p className="truncate font-medium text-[#111827]">{b.customerName}</p>
            <p className="truncate text-xs text-[#6b7280] tabular-nums">{b.customerPhone}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'driverName',
      header: 'Assigned Driver',
      render: (b) => {
        const drv = b as any;
        return b.driverName ? (
          <div className="flex items-center gap-2">
            {drv.driverAvatar ? (
              <img
                src={drv.driverAvatar}
                alt={b.driverName}
                className="h-8 w-8 rounded-full object-cover shrink-0 ring-1 ring-[#e5e7eb]"
              />
            ) : (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-semibold text-white">
                {getInitials(b.driverName)}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate font-medium text-[#111827] capitalize flex items-center gap-1.5">
                <span>{b.driverName}</span>
                {drv.driverRating ? (
                  <span className="text-xs font-medium text-[#f59e0b]">
                    ★ {Number(drv.driverRating).toFixed(1)}
                  </span>
                ) : null}
              </p>
              {drv.driverPhone ? (
                <a
                  href={`tel:${drv.driverPhone}`}
                  className="truncate block text-xs text-[#6b7280] tabular-nums hover:text-[#6366f1]"
                >
                  {drv.driverPhone}
                </a>
              ) : null}
            </div>
          </div>
        ) : (
          <span className="inline-flex items-center rounded-full bg-[#f59e0b]/10 px-2.5 py-0.5 text-xs font-medium text-[#f59e0b] whitespace-nowrap">
            Searching Driver
          </span>
        );
      },
    },
    {
      key: 'totalAmount',
      header: 'Total',
      render: (b) => (
        <span className="font-semibold text-[#111827] tabular-nums">
          ₹{(b.pricing?.totalCustomerAmount ?? (b as any).totalAmount ?? 0).toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (b) => (
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${b.status === 'Completed'
            ? 'bg-[#10b981]/10 text-[#10b981]'
            : b.status === 'Searching Driver' || b.status === 'Pending'
              ? 'bg-[#f59e0b]/10 text-[#f59e0b]'
              : b.status === 'Cancelled'
                ? 'bg-[#ef4444]/10 text-[#ef4444]'
                : 'bg-[#3b82f6]/10 text-[#3b82f6]'
            }`}
        >
          {b.status}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (b) => (
        <div className="flex items-center justify-end gap-1">
          <Link
            href={`/admin/driver-bookings/${b.id}`}
            aria-label="View booking"
            title="View Booking Details"
            className="flex h-8 w-8 items-center justify-center rounded-md bg-[#023526]/10 text-[#023526] transition-colors hover:bg-[#023526]/20"
          >
            <Eye className="h-4 w-4" />
          </Link>
        </div>
      ),
    },
  ];

  const subscriptionPassColumns: Column<DriverSubscription>[] = [
    {
      key: 'driverName',
      header: 'Driver',
      render: (sub) => (
        <div className="flex items-center gap-2">
          {sub.driverAvatar ? (
            <img
              src={sub.driverAvatar}
              alt={sub.driverName}
              className="h-8 w-8 rounded-full object-cover shrink-0 ring-1 ring-[#e5e7eb]"
            />
          ) : (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-blue-600 text-xs font-semibold text-white">
              {getInitials(sub.driverName)}
            </div>
          )}
          <div className="min-w-0">
            <Link
              href={`/admin/drivers/${sub.driverMongoId || sub.driverId || sub.id}`}
              className="truncate block font-medium text-[#111827] hover:text-[#6366f1] transition-colors"
            >
              {sub.driverName}
            </Link>
            <p className="truncate text-xs text-[#6b7280]">ID: {sub.driverId}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'planName',
      header: 'Plan',
      render: (sub) => <span className="text-sm text-[#374151]">{sub.planName}</span>,
    },
    {
      key: 'amount',
      header: 'Total',
      render: (sub) => <span className="font-semibold text-[#111827] tabular-nums">₹{sub.amount}</span>,
    },
    {
      key: 'expiryDate',
      header: 'Expiry Date',
      render: (sub) => <span className="text-xs text-[#6b7280]">{sub.expiryDate}</span>,
    },
    {
      key: 'subscriptionStatus',
      header: 'Status',
      render: (sub) => (
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${sub.subscriptionStatus === 'Expired'
            ? 'bg-[#ef4444]/10 text-[#ef4444]'
            : sub.subscriptionStatus === 'Active'
              ? 'bg-[#10b981]/10 text-[#10b981]'
              : 'bg-[#f59e0b]/10 text-[#f59e0b]'
            }`}
        >
          {sub.subscriptionStatus}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (sub) => (
        <div className="flex items-center justify-end gap-1">
          <Link
            href={`/admin/drivers/${sub.driverMongoId || sub.driverId || sub.id}`}
            aria-label="View driver"
            title="View Driver Details"
            className="flex h-8 w-8 items-center justify-center rounded-md bg-[#023526]/10 text-[#023526] transition-colors hover:bg-[#023526]/20"
          >
            <Eye className="h-4 w-4" />
          </Link>
        </div>
      ),
    },
  ];

  if (isLoading && !data) {
    return (
      <div className="space-y-9 sm:space-y-10 pb-10 animate-pulse">
        <div className="h-28 bg-primary/20 rounded-xl" />

        {/* 1. Count section skeleton */}
        <div className="space-y-2">
          <div className="h-4 w-44 bg-slate-200 rounded" />
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="card-white p-4 h-24 bg-slate-50" />
            ))}
          </div>
        </div>

        {/* 2. Collections section skeleton */}
        <div className="space-y-2">
          <div className="h-4 w-44 bg-slate-200 rounded" />
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="card-white p-4 h-24 bg-slate-50" />
            ))}
          </div>
        </div>

        {/* 3. Active section skeleton */}
        <div className="space-y-2">
          <div className="h-4 w-44 bg-slate-200 rounded" />
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="card-white p-4 h-24 bg-slate-50" />
            ))}
          </div>
        </div>

        <div className="h-64 bg-slate-50 rounded-xl card-white" />
        <div className="h-64 bg-slate-50 rounded-xl card-white" />
      </div>
    );
  }

  const renderMetricCard = (stat: MetricCardItem, tinted = false) => (
    <MetricCard
      key={stat.id}
      id={stat.id}
      label={stat.label}
      value={stat.value}
      subtext={stat.subtext}
      subtextColor={stat.subtextColor}
      valueColor={stat.valueColor}
      icon={stat.icon}
      iconColor={stat.iconColor}
      accentColor={stat.accentColor}
      href={stat.href}
      tinted={tinted}
    />
  );

  return (
    <>
      {/* Screen Loading Overlay when Refreshing (portaled to cover full viewport cleanly) */}
      {isScreenLoading &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[100] bg-slate-900/25 backdrop-blur-[2px] flex items-center justify-center animate-in fade-in duration-200">
            <div className="bg-white px-6 py-4 rounded-xl shadow-xl border border-[#e5e7eb] flex items-center gap-4 text-[#111827] animate-in zoom-in-95 duration-150">
              <div className="w-10 h-10 rounded-lg bg-[#6366f1]/10 text-[#6366f1] flex items-center justify-center shrink-0">
                <RefreshCw className="w-5 h-5 animate-spin text-[#6366f1]" />
              </div>
              <div>
                <div className="text-sm font-semibold text-[#111827]">Refreshing Live Dashboard</div>
                <div className="text-xs text-[#6b7280]">Syncing live metrics, active trips, and driver passes...</div>
              </div>
            </div>
          </div>,
          document.body
        )}

      <div className="space-y-9 sm:space-y-10 pb-10 relative">

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs font-semibold">
          {error}
        </div>
      )}

      {/* 1. Booking Counts & Volume Section */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-2 h-2 rounded-full bg-[#6366f1] ring-4 ring-[#6366f1]/15" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#374151]">
              Total Bookings & Orders Count
            </h3>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {(
            [
              { stat: countMetrics[0], variant: 'primary' as GradientVariant },
              { stat: countMetrics[1], variant: 'info' as GradientVariant },
              { stat: countMetrics[2], variant: 'ocean' as GradientVariant },
              { stat: countMetrics[3], variant: 'purple' as GradientVariant },
            ] as const
          ).map(({ stat, variant }) => {
            const Icon = stat.icon;
            return (
              <GradientCard
                key={stat.id}
                title={stat.label}
                value={stat.value}
                subtext={stat.subtext}
                variant={variant}
                href={stat.href}
                icon={<Icon className="h-4 w-4" />}
              />
            );
          })}
        </div>
      </div>

      {/* 2. Collections & Financial Overview Section */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-2 h-2 rounded-full bg-[#10b981] ring-4 ring-[#10b981]/15" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#374151]">
              Booking Collections & Financial Overview
            </h3>
          </div>
          <Link
            href="/admin/transactions"
            className="text-xs font-medium text-[#6366f1] hover:text-[#4f46e5] flex items-center gap-1 hover:underline"
          >
            <span>All Transactions</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {collectionMetrics.map((stat) => renderMetricCard(stat, false))}
        </div>
      </div>

      {/* 3. Active & Live Operations Section */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10b981] opacity-60"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#10b981]"></span>
            </span>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#374151]">
              Active & Live Operations
            </h3>
          </div>
          <Link
            href="/admin/live-operations"
            className="text-xs font-medium text-[#6366f1] hover:text-[#4f46e5] flex items-center gap-1 hover:underline"
          >
            <span>Live Operations Center</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {activeMetrics.map((stat) => renderMetricCard(stat, false))}
        </div>
      </div>

      {/* Grid 2: Expiring & Expired Driver Passes */}
      <div className="grid grid-cols-1 md:grid-cols-1 gap-4">
        <DataTable<DriverSubscription>
          columns={subscriptionPassColumns}
          data={expiredOrExpiringSubscriptions}
          keyExtractor={(sub) => sub.id}
          pageSize={5}
          isLoading={isLoading}
          serverPagination={{
            currentPage: 1,
            totalPages: 0,
            totalItems: 0,
            onPageChange: (page) => { },
          }}
          emptyMessage="No expired or expiring driver passes found."
          rowClassName={() => 'hover:bg-[#f3f4f6]/50'}
          headerActions={
            <div className="flex items-center justify-between w-full">
              <h3 className="font-semibold text-[#111827] text-base flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#f59e0b]" /> Expiring & Expired Driver Passes
              </h3>
              <Link
                href="/admin/driver-subscriptions"
                className="text-xs font-medium text-[#6366f1] hover:text-[#4f46e5] flex items-center gap-1.5 hover:underline transition-colors"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>View All Subscriptions </span>
              </Link>
            </div>
          }
        />
      </div>

      {/* Grid 3: Recent Driver Bookings */}
      <div className="space-y-4">
        <DataTable<DriverBooking>
          columns={recentBookingColumns}
          data={recentDriverBookings}
          keyExtractor={(b) => b.id}
          pageSize={5}
          isLoading={isLoading}
          serverPagination={{
            currentPage: 1,
            totalPages: 0,
            totalItems: 0,
            onPageChange: (page) => { },
          }}
          emptyMessage="No recent driver bookings recorded."
          headerActions={
            <div className="flex items-center justify-between w-full">
              <h3 className="font-semibold text-[#111827] text-base flex items-center gap-2">
                <CalendarCheck className="w-4 h-4 text-[#6366f1]" /> Recent Driver Bookings
              </h3>
              <Link
                href="/admin/driver-bookings"
                className="text-xs font-medium text-[#6366f1] hover:text-[#4f46e5] flex items-center gap-1.5 hover:underline transition-colors"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>View All Driver Bookings</span>
              </Link>
            </div>
          }
        />
      </div>
      </div>
    </>
  );
}

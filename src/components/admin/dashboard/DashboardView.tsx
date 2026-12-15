'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useDashboardStore } from '@/store/useDashboardStore';
import { useToast } from '@/context/ToastContext';
import DataTable, { Column } from '@/components/ui/DataTable';
import MetricCard, { MetricAccentColor } from '@/components/ui/MetricCard';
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
      subtextColor: 'text-emerald-700 font-medium',
      icon: CalendarCheck,
      iconColor: 'text-emerald-700',
      accentColor: 'emerald',
      valueColor: 'text-slate-900',
      href: '/admin/driver-bookings',
    },
    {
      id: 'driver-bookings',
      label: 'Driver Bookings',
      value: totalDriverBookings,
      subtext: `${localDriverBookings} Local • ${outstationDriverBookings} Outstation`,
      subtextColor: 'text-blue-700 font-medium',
      icon: Car,
      iconColor: 'text-blue-700',
      accentColor: 'blue',
      valueColor: 'text-slate-900',
      href: '/admin/driver-bookings',
    },
    {
      id: 'd-to-d-bookings',
      label: 'Driver To Driver Bookings',
      value: totalDtoDBookings,
      subtext: `${activeDtoDBookings} Active • ${completedDtoDBookings} Completed`,
      subtextColor: 'text-sky-700 font-medium',
      icon: Users,
      iconColor: 'text-sky-700',
      accentColor: 'sky',
      valueColor: 'text-slate-900',
      href: '/admin/d-to-d-bookings',
    },
    {
      id: 'valet-bookings',
      label: 'Valet Bookings',
      value: totalValetBookings,
      subtext: `${completedValetBookings} Completed • ${assignedValetStaffCount} Assigned`,
      subtextColor: 'text-purple-700 font-medium',
      icon: Building2,
      iconColor: 'text-purple-700',
      accentColor: 'purple',
      valueColor: 'text-slate-900',
      href: '/admin/valet-bookings',
    },
  ];

  // 2. Booking Collections & Revenue Section
  const collectionMetrics: MetricCardItem[] = [
    {
      id: 'total-collection',
      label: 'All Bookings Total Collection',
      value: `₹${totalBookingCollection.toLocaleString('en-IN')}`,
      subtext: ``,
      icon: DollarSign,
      iconColor: 'text-indigo-700',
      accentColor: 'indigo',
      valueColor: 'text-slate-900',
      href: '/admin/transactions',
    },
    {
      id: 'driver-collection',
      label: 'Driver Booking Total Collection',
      value: `₹${totalDriverBookingCollection.toLocaleString('en-IN')}`,
      subtext: ``,
      icon: Car,
      iconColor: 'text-emerald-700',
      accentColor: 'emerald',
      valueColor: 'text-slate-900',
      href: '/admin/driver-bookings',
    },
    {
      id: 'valet-collection',
      label: 'Valet Booking Total Collection',
      value: `₹${totalValetBookingCollection.toLocaleString('en-IN')}`,
      subtext: ``,
      icon: Building2,
      iconColor: 'text-purple-700',
      accentColor: 'purple',
      valueColor: 'text-slate-900',
      href: '/admin/valet-bookings',
    },
    {
      id: 'net-revenue',
      label: 'Platform Net Revenue',
      value: `₹${totalPlatformCommission.toLocaleString('en-IN')}`,
      subtext: '',
      icon: TrendingUp,
      iconColor: 'text-emerald-700',
      accentColor: 'emerald',
      valueColor: 'text-emerald-700',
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

  const recentBookingColumns: Column<DriverBooking>[] = [
    {
      key: 'bookingNumber',
      header: 'Booking Ref',
      render: (b) => <span className="font-mono font-bold text-slate-900">{b.bookingNumber}</span>,
    },
    {
      key: 'customerName',
      header: 'Customer',
      render: (b) => (
        <div>
          <div className="font-bold text-slate-900">{b.customerName}</div>
          <div className="text-xs font-medium text-slate-600 tabular-nums mt-0.5">{b.customerPhone}</div>
        </div>
      ),
    },
    {
      key: 'bookingType',
      header: 'Type',
      render: (b) => (
        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-primary-light text-primary border border-primary/20">
          {b.bookingType} ({b.durationHours}h)
        </span>
      ),
    },
    {
      key: 'driverName',
      header: 'Assigned Driver',
      render: (b) => {
        const drv = b as any;
        return b.driverName ? (
          <div className="flex items-center gap-2.5">
            {drv.driverAvatar ? (
              <img
                src={drv.driverAvatar}
                alt={b.driverName}
                className="w-8 h-8 rounded-full object-cover ring-1 ring-emerald-200 shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center justify-center shrink-0">
                <Car className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0">
              <div className="font-semibold text-slate-900 text-xs flex items-center gap-1.5 whitespace-nowrap capitalize">
                <span>{b.driverName}</span>
                {drv.driverRating ? (
                  <span className="text-[11px] font-semibold text-amber-600">
                    ★ {Number(drv.driverRating).toFixed(1)}
                  </span>
                ) : null}
              </div>
              <div className="text-[11px] font-medium text-slate-600 flex items-center gap-1.5 whitespace-nowrap mt-0.5 tabular-nums">
                {drv.driverPhone ? (
                  <a href={`tel:${drv.driverPhone}`} className="hover:text-emerald-700 hover:underline">
                    {drv.driverPhone}
                  </a>
                ) : null}
                {/* {drv.driverCode ? (
                  <span className="font-mono text-[10.5px] text-slate-500">
                    {drv.driverPhone ? `· ${drv.driverCode}` : drv.driverCode}
                  </span>
                ) : null} */}
              </div>
            </div>
          </div>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-semibold whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse shrink-0" />
            <span>Searching Driver</span>
          </span>
        );
      },
    },
    {
      key: 'totalAmount',
      header: 'Amount',
      render: (b) => (
        <span className="font-bold text-slate-900">
          ₹{(b.pricing?.totalCustomerAmount ?? (b as any).totalAmount ?? 0).toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (b) => (
        <span
          className={`px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap inline-block ${b.status === 'Completed'
            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            : b.status === 'Searching Driver' || b.status === 'Pending'
              ? 'bg-amber-50 text-amber-700 border border-amber-200'
              : b.status === 'Cancelled'
                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                : 'bg-sky-50 text-sky-700 border border-sky-200'
            }`}
        >
          ● {b.status}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Action',
      align: 'center',
      render: (b) => (
        <div className="flex justify-center">
          <Link
            href={`/admin/driver-bookings/${b.id}`}
            className="p-1.5 bg-indigo-50 hover:bg-indigo-600 text-indigo-600 hover:text-white rounded-md border border-indigo-200 hover:border-indigo-600 transition-all inline-flex items-center justify-center shadow-2xs active:scale-95"
            title="View Booking Details"
          >
            <Eye className="w-3.5 h-3.5" />
          </Link>
        </div>
      ),
    },
  ];

  const subscriptionPassColumns: Column<DriverSubscription>[] = [
    {
      key: 'driverName',
      header: 'Driver Name',
      render: (sub) => (
        <div className="flex items-center gap-2">
          <img
            src={sub.driverAvatar}
            alt={sub.driverName}
            className="w-7 h-7 rounded-full object-cover shrink-0 ring-1 ring-slate-200"
          />
          <div>
            <span className="font-bold text-slate-900 block">{sub.driverName}</span>
            <span className="text-[10px] text-slate-400">Driver ID: {sub.driverId}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'planName',
      header: 'Subscription Plan',
      render: (sub) => <span className="font-medium text-slate-700">{sub.planName}</span>,
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (sub) => <span className="font-bold text-slate-900">₹{sub.amount}</span>,
    },
    {
      key: 'expiryDate',
      header: 'Expiry Date',
      render: (sub) => <span className="text-slate-600 font-mono text-[11px]">{sub.expiryDate}</span>,
    },
    {
      key: 'subscriptionStatus',
      header: 'Pass Status',
      render: (sub) => (
        <span
          className={`px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap inline-block ${sub.subscriptionStatus === 'Expired'
            ? 'bg-rose-50 text-rose-700 border border-rose-200'
            : 'bg-amber-50 text-amber-800 border border-amber-200'
            }`}
        >
          {sub.subscriptionStatus}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Action',
      align: 'center',
      render: (sub) => (
        <div className="flex justify-center">
          <Link
            href={`/admin/drivers/${sub.driverMongoId || sub.driverId || sub.id}`}
            className="p-1.5 bg-indigo-50 hover:bg-indigo-600 text-indigo-600 hover:text-white rounded-md border border-indigo-200 hover:border-indigo-600 transition-all inline-flex items-center justify-center shadow-2xs active:scale-95"
            title="View Driver Details"
          >
            <Eye className="w-3.5 h-3.5" />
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

  const renderMetricCard = (stat: MetricCardItem) => (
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
    />
  );

  return (
    <div className="space-y-9 sm:space-y-10 pb-10 relative">
      {/* Screen Loading Overlay when Refreshing */}
      {isScreenLoading && (
        <div className="fixed inset-0 z-50 bg-slate-900/25 backdrop-blur-[2px] flex items-center justify-center transition-all animate-in fade-in duration-200">
          <div className="bg-white/95 backdrop-blur-md px-6 py-4 rounded-2xl shadow-2xl border border-slate-200/90 flex items-center gap-4 text-slate-800 animate-in zoom-in-95 duration-150">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-100/80 shadow-2xs">
              <RefreshCw className="w-5 h-5 animate-spin text-emerald-600" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">Refreshing Live Dashboard</div>
              <div className="text-xs text-slate-500">Syncing live metrics, active trips, and driver passes...</div>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs font-semibold">
          {error}
        </div>
      )}

      {/* 1. Booking Counts & Volume Section */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-2.5 h-2.5 rounded-full bg-primary ring-2 ring-primary/20" />
            <h3 className="text-xs sm:text-[13px] font-bold uppercase tracking-wider text-slate-700">
              Total Bookings & Orders Count
            </h3>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {countMetrics.map(renderMetricCard)}
        </div>
      </div>

      {/* 2. Collections & Financial Overview Section */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-600 ring-2 ring-emerald-600/20" />
            <h3 className="text-xs sm:text-[13px] font-bold uppercase tracking-wider text-slate-700">
              Booking Collections & Financial Overview
            </h3>
          </div>
          <Link
            href="/admin/transactions"
            className="text-[11px] font-bold text-primary hover:text-primary-hover flex items-center gap-1 hover:underline"
          >
            <span>All Transactions</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {collectionMetrics.map(renderMetricCard)}
        </div>
      </div>

      {/* 3. Active & Live Operations Section */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <h3 className="text-xs sm:text-[13px] font-bold uppercase tracking-wider text-slate-700">
              Active & Live Operations
            </h3>
          </div>
          <Link
            href="/admin/live-operations"
            className="text-[11px] font-bold text-primary hover:text-primary-hover flex items-center gap-1 hover:underline"
          >
            <span>Live Operations Center</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {activeMetrics.map(renderMetricCard)}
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
          rowClassName={(sub) =>
            sub.subscriptionStatus === 'Expiring Soon'
              ? 'bg-amber-50/70 hover:bg-amber-100/80 border-l-4 border-l-amber-500'
              : sub.subscriptionStatus === 'Expired'
                ? 'bg-rose-50/70 hover:bg-rose-100/80 border-l-4 border-l-rose-500'
                : sub.subscriptionStatus === 'Active'
                  ? 'bg-emerald-50/40 hover:bg-emerald-100/60 border-l-4 border-l-emerald-500'
                  : 'bg-slate-100/70 hover:bg-slate-200/70 border-l-4 border-l-slate-400'
          }
          headerActions={
            <div className="flex items-center justify-between w-full">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-500" /> Expiring & Expired Driver Passes
              </h3>
              <Link
                href="/admin/driver-subscriptions"
                className="text-xs font-bold text-primary hover:text-primary-hover flex items-center gap-1.5 hover:underline transition-colors"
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
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <CalendarCheck className="w-4 h-4 text-primary" /> Recent Driver Bookings
              </h3>
              <Link
                href="/admin/driver-bookings"
                className="text-xs font-bold text-primary hover:text-primary-hover flex items-center gap-1.5 hover:underline transition-colors"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>View All Driver Bookings</span>
              </Link>
            </div>
          }
        />
      </div>
    </div>
  );
}

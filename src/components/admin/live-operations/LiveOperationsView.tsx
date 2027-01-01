'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRentalStore } from '@/store/useRentalStore';
import DataTable, { Column } from '@/components/ui/DataTable';
import MetricCard from '@/components/ui/MetricCard';
import SmartAvatar from '@/components/ui/SmartAvatar';
import { DriverBooking, Driver } from '@/types';
import {
  Car,
  MapPin,
  Phone,
  Compass,
  Navigation,
  Zap,
  Eye,
  Activity,
  Filter,
  UserCheck,
  AlertTriangle,
} from 'lucide-react';

export default function LiveOperationsView() {
  const {
    driverBookings,
    drivers,
    setSelectedDriverBookingId,
    setSelectedDriverId,
    setActiveTab,
  } = useRentalStore();

  const [activeTabState, setActiveTabState] = useState<'driver-trips' | 'online-drivers'>('driver-trips');
  const [driverStatusFilter, setDriverStatusFilter] = useState('All');

  // Filter active driver bookings (ongoing trips / dispatching)
  const activeDriverBookings = driverBookings.filter((b) => {
    const isLive =
      b.status === 'Service Started' ||
      b.status === 'Driver Arriving' ||
      b.status === 'Searching Driver' ||
      b.status === 'Driver Assigned';

    if (!isLive) return false;
    return driverStatusFilter === 'All' || b.status === driverStatusFilter;
  });

  // Filter pending dispatch requests
  const pendingRequests = driverBookings.filter(
    (b) => b.status === 'Searching Driver' || b.status === 'Pending'
  );

  // Online drivers roster
  const onlineDrivers = drivers.filter((d) => d.dutyStatus === 'Online');
  const availableDrivers = onlineDrivers.filter((d) => d.availability === 'Available');

  // Columns for Ongoing Driver Trips Table
  const driverTripColumns: Column<DriverBooking>[] = [
    {
      key: 'bookingNumber',
      header: 'Booking',
      className: 'min-w-[120px] whitespace-nowrap',
      render: (b) => (
        <div>
          <Link
            href={`/admin/driver-bookings/${b.id}`}
            className="font-semibold text-[#111827] hover:text-[#6366f1] transition-colors whitespace-nowrap"
          >
            {b.bookingNumber}
          </Link>
          <p className="text-xs text-[#6b7280] mt-0.5 whitespace-nowrap">
            {b.bookingType} · {b.durationHours}h
          </p>
        </div>
      ),
    },
    {
      key: 'customerName',
      header: 'Customer',
      className: 'min-w-[170px] whitespace-nowrap',
      render: (b) => (
        <div>
          <p className="font-medium text-[#111827] whitespace-nowrap">{b.customerName}</p>
          <p className="text-xs text-[#6b7280] tabular-nums whitespace-nowrap">{b.customerPhone}</p>
        </div>
      ),
    },
    {
      key: 'vehicleInfo',
      header: 'Vehicle',
      className: 'min-w-[130px] whitespace-nowrap',
      render: (b) => (
        <span className="text-sm text-[#374151] whitespace-nowrap">
          {b.vehicleInfo.model}
        </span>
      ),
    },
    {
      key: 'pickupLocation',
      header: 'Route',
      className: 'min-w-[220px]',
      render: (b) => (
        <div className="max-w-[250px] space-y-1">
          <div className="text-xs text-[#111827] flex items-center gap-1.5 min-w-0">
            <MapPin className="w-3.5 h-3.5 text-[#10b981] shrink-0" />
            <span className="truncate">{b.pickupLocation}</span>
          </div>
          <div className="text-xs text-[#6b7280] flex items-center gap-1.5 min-w-0">
            <Navigation className="w-3.5 h-3.5 text-[#ef4444] shrink-0" />
            <span className="truncate">{b.destinationLocation}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'driverName',
      header: 'Assigned Driver',
      className: 'min-w-[180px] whitespace-nowrap',
      render: (b) =>
        b.driverName ? (
          <div className="flex items-center gap-2.5">
            <SmartAvatar name={b.driverName} src={b.driverAvatar} gradient="indigo" fallback="D" />
            <div className="min-w-0">
              <p className="font-medium text-[#111827] truncate flex items-center gap-1">
                <span>{b.driverName}</span>
                <span className="text-xs text-[#f59e0b]">★ {b.driverRating}</span>
              </p>
              {b.driverPhone && (
                <a href={`tel:${b.driverPhone}`} className="text-xs text-[#6b7280] hover:text-[#6366f1] tabular-nums">
                  {b.driverPhone}
                </a>
              )}
            </div>
          </div>
        ) : (
          <span className="inline-flex items-center rounded-full bg-[#f59e0b]/10 px-2.5 py-0.5 text-xs font-medium text-[#f59e0b] whitespace-nowrap">
            Searching Driver
          </span>
        ),
    },
    {
      key: 'totalAmount',
      header: 'Total',
      align: 'right',
      className: 'min-w-[100px] whitespace-nowrap',
      render: (b) => (
        <span className="font-semibold text-[#111827] tabular-nums">
          ₹{b.pricing.totalCustomerAmount.toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      className: 'min-w-[125px] whitespace-nowrap',
      render: (b) => (
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${b.status === 'Service Started'
            ? 'bg-[#10b981]/10 text-[#10b981]'
            : b.status === 'Driver Arriving'
              ? 'bg-[#3b82f6]/10 text-[#3b82f6]'
              : 'bg-[#f59e0b]/10 text-[#f59e0b]'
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
      className: 'whitespace-nowrap',
      render: (b) => (
        <div className="flex justify-end">
          <Link
            href={`/admin/driver-bookings/${b.id}`}
            className="flex h-8 w-8 items-center justify-center rounded-md bg-[#023526]/10 text-[#023526] transition-colors hover:bg-[#023526]/20"
            title="View Booking Details"
            aria-label="View booking"
          >
            <Eye className="h-4 w-4" />
          </Link>
        </div>
      ),
    },
  ];

  // Columns for Online Driver Duty Roster Table
  const onlineDriverColumns: Column<Driver>[] = [
    {
      key: 'name',
      header: 'Driver',
      className: 'min-w-[190px] whitespace-nowrap',
      render: (d) => (
        <div className="flex items-center gap-2.5">
          <SmartAvatar name={d.name} src={d.avatar} gradient="indigo" fallback="D" />
          <div className="min-w-0">
            <p className="font-medium text-[#111827] truncate">{d.name}</p>
            <p className="text-xs text-[#6b7280] tabular-nums whitespace-nowrap">{d.phone} · ★ {d.rating}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'availability',
      header: 'Availability',
      className: 'min-w-[120px] whitespace-nowrap',
      render: (d) => (
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${d.availability === 'Available'
            ? 'bg-[#10b981]/10 text-[#10b981]'
            : 'bg-[#f59e0b]/10 text-[#f59e0b]'
            }`}
        >
          {d.availability}
        </span>
      ),
    },
    {
      key: 'currentLocation',
      header: 'Location',
      className: 'min-w-[170px]',
      render: (d) => (
        <div className="flex items-center gap-1.5 text-sm text-[#374151]">
          <MapPin className="w-3.5 h-3.5 text-[#10b981] shrink-0" />
          <span className="truncate">{d.currentLocation}</span>
        </div>
      ),
    },
    {
      key: 'subscription',
      header: 'Subscription',
      className: 'min-w-[160px] whitespace-nowrap',
      render: (d) => (
        <span className="text-sm text-[#374151]">
          {d.subscription.planName} ({d.subscription.status})
        </span>
      ),
    },
    {
      key: 'completedBookings',
      header: 'Trips',
      className: 'min-w-[90px] whitespace-nowrap',
      render: (d) => <span className="text-sm font-medium text-[#111827] tabular-nums">{d.completedBookings}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      className: 'whitespace-nowrap',
      render: (d) => (
        <div className="flex items-center justify-end gap-1.5">
          <a
            href={`tel:${d.phone}`}
            className="px-2.5 py-1 bg-[#10b981]/10 hover:bg-[#10b981]/20 text-[#10b981] text-xs font-medium rounded-md flex items-center gap-1 whitespace-nowrap transition-colors"
          >
            <Phone className="w-3 h-3" /> Call
          </a>
          <Link
            href={`/admin/drivers/${d.id}`}
            className="px-2.5 py-1 bg-[#6366f1]/10 hover:bg-[#6366f1]/20 text-[#6366f1] text-xs font-medium rounded-md transition-colors flex items-center gap-1 whitespace-nowrap"
            title="View Driver Profile"
          >
            <Eye className="w-3.5 h-3.5" /> Profile
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Global MetricCard Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Ongoing Driver Trips"
          value={activeDriverBookings.length}
          subtext="Trips in progress"
          icon={Car}
          accentColor="emerald"
        />
        <MetricCard
          label="Pending Dispatch"
          value={pendingRequests.length}
          subtext="Searching driver"
          icon={AlertTriangle}
          accentColor="amber"
        />
        <MetricCard
          label="Drivers Duty Online"
          value={onlineDrivers.length}
          subtext="Active duty fleet"
          icon={Activity}
          accentColor="teal"
        />
        <MetricCard
          label="Available Drivers"
          value={availableDrivers.length}
          subtext="Ready for assignment"
          icon={UserCheck}
          accentColor="sky"
        />
      </div>

      {/* Navigation Tab Bar - Segmented Control */}
      <div className="flex justify-center border-b border-slate-200/80 pb-3">
        <div className="inline-flex items-center p-1 bg-slate-100/90 border border-slate-200/80 rounded-xl shadow-2xs gap-1">
          <button
            onClick={() => setActiveTabState('driver-trips')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${activeTabState === 'driver-trips'
              ? 'bg-primary text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
              }`}
          >
            <Car className="w-4 h-4" /> Ongoing Driver Trips ({activeDriverBookings.length})
          </button>

          <button
            onClick={() => setActiveTabState('online-drivers')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${activeTabState === 'online-drivers'
              ? 'bg-primary text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
              }`}
          >
            <Activity className="w-4 h-4 text-emerald-400" /> Online Drivers ({onlineDrivers.length})
          </button>
        </div>
      </div>

      {/* Dynamic Tab Tables */}
      {activeTabState === 'driver-trips' && (
        <DataTable<DriverBooking>
          columns={driverTripColumns}
          data={activeDriverBookings}
          keyExtractor={(b) => b.id}
          pageSize={8}
          searchPlaceholder="Search booking #, customer, driver, route..."
          searchFilterKeys={['bookingNumber', 'customerName', 'driverName', 'pickupLocation']}
          emptyMessage="No active driver trips currently in execution."
          headerActions={
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Filter className="w-3.5 h-3.5" /> Status Filter:
              <select
                value={driverStatusFilter}
                onChange={(e) => setDriverStatusFilter(e.target.value)}
                className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="All">All Live Statuses</option>
                <option value="Service Started">Service Started</option>
                <option value="Driver Arriving">Driver Arriving</option>
                <option value="Searching Driver">Searching Driver</option>
              </select>
            </div>
          }
        />
      )}

      {activeTabState === 'online-drivers' && (
        <DataTable<Driver>
          columns={onlineDriverColumns}
          data={onlineDrivers}
          keyExtractor={(d) => d.id}
          pageSize={8}
          searchPlaceholder="Search driver name, phone, location..."
          searchFilterKeys={['name', 'phone', 'currentLocation']}
          emptyMessage="No drivers currently online on duty."
        />
      )}
    </div>
  );
}

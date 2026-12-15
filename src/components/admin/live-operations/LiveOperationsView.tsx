'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRentalStore } from '@/store/useRentalStore';
import DataTable, { Column } from '@/components/ui/DataTable';
import MetricCard from '@/components/ui/MetricCard';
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
      header: 'Booking Ref',
      className: 'whitespace-nowrap',
      render: (b) => <span className="font-mono font-bold text-slate-900 whitespace-nowrap">{b.bookingNumber}</span>,
    },
    {
      key: 'customerName',
      header: 'Customer Info',
      className: 'whitespace-nowrap',
      render: (b) => (
        <div>
          <div className="font-bold text-slate-900 whitespace-nowrap">{b.customerName}</div>
          <div className="text-[11px] font-medium text-slate-500 whitespace-nowrap">{b.customerPhone}</div>
        </div>
      ),
    },
    {
      key: 'bookingType',
      header: 'Trip Type',
      className: 'whitespace-nowrap',
      render: (b) => (
        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-primary-light text-primary inline-block whitespace-nowrap">
          {b.bookingType} ({b.durationHours}h)
        </span>
      ),
    },
    {
      key: 'vehicleInfo',
      header: 'Vehicle',
      className: 'whitespace-nowrap',
      render: (b) => (
        <span className="text-xs text-slate-800 font-semibold whitespace-nowrap">
          {b.vehicleInfo.model}
        </span>
      ),
    },
    {
      key: 'pickupLocation',
      header: 'Live Route (Pickup → Drop)',
      render: (b) => (
        <div className="max-w-[260px] space-y-1">
          <div className="text-xs text-slate-800 font-medium flex items-center gap-1.5 min-w-0">
            <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span className="truncate">{b.pickupLocation}</span>
          </div>
          <div className="text-[11px] text-slate-600 font-medium flex items-center gap-1.5 min-w-0">
            <Navigation className="w-3.5 h-3.5 text-rose-500 shrink-0" />
            <span className="truncate">{b.destinationLocation}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'driverName',
      header: 'Assigned Duty Driver',
      render: (b) =>
        b.driverName ? (
          <div className="flex items-center gap-2">
            <img src={b.driverAvatar} alt={b.driverName} className="w-7 h-7 rounded-full object-cover shrink-0 ring-1 ring-emerald-200" />
            <div>
              <div className="font-bold text-slate-900 text-xs flex items-center gap-1">
                {b.driverName} <span className="text-[10px] text-amber-500 font-bold">⭐ {b.driverRating}</span>
              </div>
              {b.driverPhone && (
                <a href={`tel:${b.driverPhone}`} className="text-[10px] font-bold text-primary hover:underline flex items-center gap-0.5">
                  <Phone className="w-2.5 h-2.5" /> Call Driver
                </a>
              )}
            </div>
          </div>
        ) : (
          <span className="text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded text-[10px] border border-amber-200 whitespace-nowrap inline-block">
            Dispatch Searching Driver...
          </span>
        ),
    },
    {
      key: 'totalAmount',
      header: 'Trip Fare',
      render: (b) => (
        <span className="font-bold text-slate-900">
          ₹{b.pricing.totalCustomerAmount.toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Live Status',
      render: (b) => (
        <span
          className={`px-2.5 py-1 rounded text-[10px] font-bold whitespace-nowrap inline-block ${b.status === 'Service Started'
            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            : b.status === 'Driver Arriving'
              ? 'bg-sky-50 text-sky-700 border border-sky-200'
              : 'bg-amber-50 text-amber-700 border border-amber-200'
            }`}
        >
          ● {b.status}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'center',
      render: (b) => (
        <div className="flex justify-center">
          <Link
            href={`/admin/driver-bookings/${b.id}`}
            className="p-1.5 bg-indigo-50 hover:bg-indigo-600 text-indigo-600 hover:text-white rounded-md border border-indigo-200 hover:border-indigo-600 transition-all inline-flex items-center justify-center shadow-2xs active:scale-95"
            title="View Booking Details"
          >
            <Eye className="w-4 h-4" />
          </Link>
        </div>
      ),
    },
  ];

  // Columns for Online Driver Duty Roster Table
  const onlineDriverColumns: Column<Driver>[] = [
    {
      key: 'name',
      header: 'Driver Profile',
      className: 'whitespace-nowrap',
      render: (d) => (
        <div className="flex items-center gap-3">
          <img src={d.avatar} alt={d.name} className="w-8 h-8 rounded-full object-cover ring-2 ring-emerald-200 shrink-0" />
          <div>
            <div className="font-bold text-slate-900 text-xs whitespace-nowrap">{d.name}</div>
            <div className="text-[11px] font-medium text-slate-500 whitespace-nowrap">{d.phone} • ⭐ {d.rating}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'availability',
      header: 'Duty Availability',
      className: 'whitespace-nowrap',
      render: (d) => (
        <span
          className={`px-2.5 py-1 rounded text-[10px] font-bold whitespace-nowrap inline-block ${d.availability === 'Available'
            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            : 'bg-amber-50 text-amber-700 border border-amber-200'
            }`}
        >
          {d.availability}
        </span>
      ),
    },
    {
      key: 'currentLocation',
      header: 'GPS Location',
      render: (d) => (
        <div className="flex items-center gap-1 text-slate-700 font-medium">
          <MapPin className="w-3 h-3 text-emerald-600 shrink-0" /> {d.currentLocation}
        </div>
      ),
    },
    {
      key: 'subscription',
      header: 'Subscription Pass',
      render: (d) => (
        <span className="font-bold text-slate-900 text-xs">
          {d.subscription.planName} ({d.subscription.status})
        </span>
      ),
    },
    {
      key: 'completedBookings',
      header: 'Trips Completed',
      render: (d) => <span className="font-bold text-slate-900">{d.completedBookings} Trips</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'center',
      render: (d) => (
        <div className="flex items-center justify-center gap-1.5">
          <a
            href={`tel:${d.phone}`}
            className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold rounded-md border border-emerald-200/80 flex items-center gap-1 whitespace-nowrap transition-all shadow-2xs"
          >
            <Phone className="w-3 h-3 text-emerald-700" /> Call
          </a>
          <Link
            href={`/admin/drivers/${d.id}`}
            className="px-2.5 py-1 bg-primary-light hover:bg-primary text-primary hover:text-white text-[11px] font-bold rounded-md border border-primary/20 hover:border-primary transition-all flex items-center gap-1 whitespace-nowrap shadow-2xs"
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

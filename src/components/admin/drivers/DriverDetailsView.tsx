'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useRentalStore } from '@/store/useRentalStore';
import { useDriverStore } from '@/store/useDriverStore';
import Link from 'next/link';
import Modal from '@/components/ui/Modal';
import DataTable, { Column } from '@/components/ui/DataTable';
import MetricCard, { MetricCardProps } from '@/components/ui/MetricCard';
import {
  ArrowLeft,
  User,
  ShieldCheck,
  Award,
  DollarSign,
  Star,
  Phone,
  Mail,
  MapPin,
  CalendarCheck,
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  Eye,
  ZoomIn,
  Car,
  CreditCard,
  Ban,
  Check,
  Landmark,
  Copy,
} from 'lucide-react';

interface DriverDetailsViewProps {
  driverId?: string;
}

export default function DriverDetailsView({ driverId }: DriverDetailsViewProps = {}) {
  const router = useRouter();
  const { selectedDriverId, driverBookings: fallbackBookings } = useRentalStore();
  const {
    currentDriver: driver,
    driverStats,
    driverBookings,
    bookingsPagination,
    isLoading,
    isBookingsLoading,
    tripFilter,
    setTripFilter,
    fetchDriverById,
    fetchDriverBookings,
    updateDriverStatus,
  } = useDriverStore();

  const [selectedDocImage, setSelectedDocImage] = useState<{ title: string; url: string } | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [tripSearchQuery, setTripSearchQuery] = useState('');
  const [debouncedTripSearch, setDebouncedTripSearch] = useState('');
  const isInitialSearchMount = useRef(true);

  const copyToClipboard = (text: string, fieldKey: string) => {
    if (!text || text === 'Not provided') return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldKey);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const activeDriverId = driverId || selectedDriverId;

  // Debounce driver trips search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedTripSearch(tripSearchQuery);
    }, 300);
    return () => clearTimeout(handler);
  }, [tripSearchQuery]);

  // Initial driver profile fetch (only runs when activeDriverId changes)
  useEffect(() => {
    if (activeDriverId) {
      fetchDriverById(activeDriverId, {
        tripFilter: 'all',
        page: 1,
        limit: 5,
      });
    }
  }, [activeDriverId, fetchDriverById]);

  // Trip search effect: queries bookings only without triggering full-page reload
  useEffect(() => {
    if (isInitialSearchMount.current) {
      isInitialSearchMount.current = false;
      return;
    }
    if (activeDriverId) {
      fetchDriverBookings(activeDriverId, {
        tripFilter,
        page: 1,
        limit: bookingsPagination?.limit || 5,
        search: debouncedTripSearch.trim() || undefined,
      });
    }
  }, [debouncedTripSearch]);

  const handleTripFilterChange = (newFilter: 'all' | 'completed' | 'active' | 'cancelled') => {
    setTripFilter(newFilter);
    if (activeDriverId) {
      fetchDriverBookings(activeDriverId, {
        tripFilter: newFilter,
        page: 1,
        limit: bookingsPagination?.limit || 5,
        search: debouncedTripSearch.trim() || undefined,
      });
    }
  };

  const handlePageChange = (newPage: number) => {
    if (activeDriverId) {
      fetchDriverBookings(activeDriverId, {
        tripFilter,
        page: newPage,
        limit: bookingsPagination?.limit || 5,
        search: debouncedTripSearch.trim() || undefined,
      });
    }
  };

  const handlePageSizeChange = (newLimit: number) => {
    if (activeDriverId) {
      fetchDriverBookings(activeDriverId, {
        tripFilter,
        page: 1,
        limit: newLimit,
        search: debouncedTripSearch.trim() || undefined,
      });
    }
  };

  const handleStatusUpdate = async (newStatus: string) => {
    if (driver?.id) {
      await updateDriverStatus(driver.id, newStatus);
    }
  };

  const tripColumns: Column<any>[] = [
    {
      key: 'bookingNumber',
      header: 'Booking Ref',
      className: 'w-px whitespace-nowrap',
      render: (trip) => (
        <Link
          href={`/admin/driver-bookings/${trip.id || trip._id}`}
          className="font-mono font-bold text-slate-900 hover:text-emerald-700 hover:underline text-[13px] inline-block whitespace-nowrap transition-colors"
        >
          {trip.bookingNumber}
        </Link>
      ),
    },
    {
      key: 'bookingDate',
      header: 'Date & Time',
      className: 'min-w-[145px] whitespace-nowrap',
      render: (trip) => (
        <div className="whitespace-nowrap">
          <div className="text-xs font-bold text-slate-900">{trip.bookingDate}</div>
          <div className="text-xs text-slate-700 font-semibold font-mono mt-0.5">{trip.bookingTime}</div>
        </div>
      ),
    },
    {
      key: 'customerName',
      header: 'Customer',
      className: 'whitespace-nowrap',
      render: (trip) => (
        <div>
          <span className="font-bold text-slate-900 text-[13px] block">{trip.customerName}</span>
          {trip.customerPhone ? (
            <a
              href={`tel:${trip.customerPhone}`}
              className="text-xs text-slate-700 hover:text-emerald-700 hover:underline font-semibold inline-flex items-center gap-1 mt-0.5 transition-colors"
            >
              <Phone className="w-3 h-3 text-slate-500 shrink-0" />
              <span>{trip.customerPhone}</span>
            </a>
          ) : (
            <span className="text-xs text-slate-500 font-medium block mt-0.5">No phone</span>
          )}
        </div>
      ),
    },
    {
      key: 'bookingType',
      header: 'Type / Duration',
      className: 'min-w-[140px] whitespace-nowrap',
      render: (trip) => (
        <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-nowrap">
          {trip.bookingType} ({trip.durationHours}h)
        </span>
      ),
    },
    {
      key: 'vehicleInfo',
      header: 'Customer Vehicle',
      className: 'whitespace-nowrap',
      render: (trip) => (
        <div className="whitespace-nowrap">
          <span className="font-bold text-slate-900 text-xs block">{trip.vehicleInfo?.model || 'Vehicle'}</span>
          <span className="text-xs text-slate-600 font-semibold font-mono">{trip.vehicleInfo?.plateNumber || '-'}</span>
        </div>
      ),
    },
    {
      key: 'driverEarnings',
      header: 'Driver Earnings',
      align: 'right',
      className: 'w-px whitespace-nowrap',
      render: (trip) => (
        <span className="font-bold text-emerald-700 text-[13px] whitespace-nowrap">
          ₹{(trip.pricing?.driverEarnings ?? trip.driverEarnings ?? 0).toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trip Status',
      align: 'center',
      className: 'w-px whitespace-nowrap',
      render: (trip) => {
        const isCompleted = trip.status === 'Completed';
        const isCancelled = trip.status === 'Cancelled';
        return (
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border whitespace-nowrap ${isCompleted
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : isCancelled
                ? 'bg-rose-50 text-rose-800 border-rose-200'
                : 'bg-sky-50 text-sky-800 border-sky-200'
              }`}
          >
            {trip.status}
          </span>
        );
      },
    },
  ];

  const filteredTrips = driverBookings && driverBookings.length > 0
    ? driverBookings
    : fallbackBookings.filter((b) => b.driverId === driver?.id);

  if (isLoading) {
    return (
      <div className="p-12 text-center text-slate-500 flex flex-col items-center justify-center gap-2">
        <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-medium">Loading driver profile...</span>
      </div>
    );
  }

  if (!driver) {
    return (
      <div className="card-white p-8 text-center text-slate-500 space-y-2">
        <p className="font-semibold text-slate-800">Driver profile not found.</p>
        <button onClick={() => router.back()} className="text-primary font-bold underline text-xs cursor-pointer">
          Go back to Drivers list
        </button>
      </div>
    );
  }

  const completionRate =
    driver.totalBookings > 0 ? Math.round((driver.completedBookings / driver.totalBookings) * 100) : 100;

  const licenseNumber = driver.verification?.licenseNumber || driver.licenseNumber || 'Not provided';
  const licenseExpiry = driver.verification?.licenseExpiry || 'Not provided';
  const licenseImage = driver.verification?.licenseImage || driver.drivingLicense || '';

  const aadhaarNumber =
    driver.verification?.aadhaarNumber ||
    driver.aadhaarNumber ||
    (driver.verification?.idProofType === 'Aadhaar Card' ? driver.verification?.idProofNumber : '') ||
    '';
  const aadhaarFront =
    driver.verification?.aadhaarCardFront ||
    driver.aadhaarCardFront ||
    (driver.verification?.idProofType === 'Aadhaar Card' ? driver.verification?.idProofImage : '') ||
    '';
  const aadhaarBack =
    driver.verification?.aadhaarCardBack ||
    driver.aadhaarCardBack ||
    driver.verification?.idProofImageBack ||
    '';

  const panNumber =
    driver.verification?.pancardNumber ||
    driver.pancardNumber ||
    (driver.verification?.idProofType === 'PAN Card' ? driver.verification?.idProofNumber : '') ||
    '';
  const panImage =
    driver.verification?.pancard ||
    driver.pancard ||
    (driver.verification?.idProofType === 'PAN Card' ? driver.verification?.idProofImage : '') ||
    '';

  const passportId =
    driver.verification?.passportId ||
    driver.passportId ||
    (driver.verification?.idProofType === 'Passport' ? driver.verification?.idProofNumber : '') ||
    '';
  const passportImage =
    driver.verification?.passport ||
    driver.passport ||
    (driver.verification?.idProofType === 'Passport' ? driver.verification?.idProofImage : '') ||
    '';

  return (
    <div className="space-y-4 pb-10 max-w-7xl mx-auto">
      {/* Top Header Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          onClick={() => router.back()}
          className="text-xs font-bold text-slate-600 hover:text-slate-900 flex items-center gap-1.5 bg-white border border-stone-200 px-3 py-1.5 rounded-lg shadow-xs w-fit cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-slate-100 text-slate-800 border border-slate-200">
            ID: {driver.id}
          </span>

          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Status:
            </span>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold border ${driver.status === 'Approved'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : driver.status === 'Pending Approval'
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}
            >
              {driver.status}
            </span>
          </div>

          {driver.status === 'Pending Approval' && (
            <>
              <button
                type="button"
                onClick={() => handleStatusUpdate('Approved')}
                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-2xs flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
              >
                <Check className="w-3.5 h-3.5" /> Approve Driver
              </button>
              <button
                type="button"
                onClick={() => handleStatusUpdate('Rejected')}
                className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg shadow-2xs flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
              >
                <Ban className="w-3.5 h-3.5" /> Reject Driver
              </button>
            </>
          )}

          {driver.status === 'Approved' && (
            <button
              type="button"
              onClick={() => handleStatusUpdate('Suspended')}
              className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg shadow-2xs flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
            >
              <Ban className="w-3.5 h-3.5" /> Suspend
            </button>
          )}

          {driver.status === 'Suspended' && (
            <button
              type="button"
              onClick={() => handleStatusUpdate('Approved')}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-2xs flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
            >
              <Check className="w-3.5 h-3.5" /> Reactivate
            </button>
          )}
        </div>
      </div>

      {/* Driver Personal & Contact Banner */}
      <div className="card-white p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 bg-gradient-to-r from-emerald-50/40 via-white to-stone-50">
        <div className="flex items-center gap-5">
          <div className="relative">
            <img
              src={driver.avatar}
              alt={driver.name}
              className="w-20 h-20 rounded-full object-cover ring-4 ring-emerald-100 shadow-sm"
            />
            <span
              className={`absolute bottom-0 right-0 w-4 h-4 rounded-full border-2 border-white ${driver.dutyStatus === 'Online' ? 'bg-emerald-500' : 'bg-slate-400'
                }`}
              title={`Duty: ${driver.dutyStatus}`}
            ></span>
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">{driver.name}</h2>
              <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-100 text-emerald-900 border border-emerald-200">
                {driver.dutyStatus} ({driver.availability})
              </span>
            </div>
            <div className="text-xs text-slate-600 flex flex-wrap items-center gap-4 pt-1">
              <span className="flex items-center gap-1.5 font-medium">
                <Phone className="w-3.5 h-3.5 text-emerald-600" /> {driver.phone}
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <Mail className="w-3.5 h-3.5 text-sky-600" /> {driver.email}
              </span>
              <span className="flex items-center gap-1.5 font-semibold text-slate-700">
                <MapPin className="w-3.5 h-3.5 text-amber-600" /> {driver.currentLocation}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs w-full md:w-auto">
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-center flex-1 md:flex-initial min-w-[100px]">
            <span className="text-[10px] text-amber-800 font-bold block uppercase">Driver Rating</span>
            <span className="text-lg font-bold text-amber-900">⭐ {driver.rating > 0 ? driver.rating : 'New'}</span>
          </div>

          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-center flex-1 md:flex-initial min-w-[100px]">
            <span className="text-[10px] text-emerald-800 font-bold block uppercase">Completion Rate</span>
            <span className="text-lg font-bold text-emerald-900">{completionRate}%</span>
          </div>
        </div>
      </div>

      {/* Driver Performance Stats - Global MetricCards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {(
          [
            {
              label: 'Total Bookings Received',
              value: driverStats?.totalBookings ?? driver.totalBookings ?? 0,
              icon: Car,
              accentColor: 'emerald',
              valueColor: 'text-slate-900',
            },
            {
              label: 'Successfully Completed',
              value: driverStats?.completedBookings ?? driver.completedBookings ?? 0,
              icon: CheckCircle2,
              accentColor: 'emerald',
              valueColor: 'text-emerald-700',
            },
            {
              label: 'Cancelled / Missed',
              value: driverStats?.cancelledBookings ?? driver.cancelledBookings ?? 0,
              icon: XCircle,
              accentColor: 'rose',
              valueColor: 'text-rose-700',
            },
            {
              label: 'Net Earned Revenue',
              value: `₹${(driverStats?.totalEarnings ?? driver.earnings?.total ?? 0).toLocaleString('en-IN')}`,
              icon: DollarSign,
              accentColor: 'amber',
              valueColor: 'text-slate-900',
            },
          ] as MetricCardProps[]
        ).map((card) => (
          <MetricCard key={card.label} {...card} />
        ))}
      </div>

      {/* SECTION 1: Identity & KYC Verification Documents */}
      <div className="space-y-3 mt-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <ShieldCheck className="w-4.5 h-4.5 text-emerald-600" /> Identity & Verification Documents
          </h3>
          <span className="text-[11px] text-slate-500 font-medium">
            Official government credentials & photo verification
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Card 1: Driving License Details */}
          <div className="card-white p-5 space-y-4 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h3 className="font-bold text-slate-800 text-[11px] uppercase tracking-wider flex items-center gap-2">
                  <FileText className="w-3.5 h-3.5 text-emerald-600" /> Driving License
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border ${driver.verification?.status === 'Verified' || driver.status === 'Approved'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                >
                  {driver.verification?.status || 'Pending'}
                </span>
              </div>

              <div className="divide-y divide-slate-100 text-xs">
                <div className="py-2 first:pt-0 flex justify-between items-center gap-2">
                  <span className="text-slate-600 font-semibold">License #:</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold font-mono text-slate-900 text-[13px]">{licenseNumber}</span>
                    {licenseNumber && licenseNumber !== 'Not provided' && (
                      <button
                        type="button"
                        onClick={() => copyToClipboard(licenseNumber, 'license')}
                        className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 cursor-pointer transition-colors"
                        title="Copy License Number"
                      >
                        {copiedField === 'license' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      </button>
                    )}
                  </div>
                </div>
                <div className="py-2 last:pb-0 flex justify-between items-center gap-2">
                  <span className="text-slate-600 font-semibold">Expiry Date:</span>
                  <span className="font-bold text-slate-900 text-[13px]">{licenseExpiry}</span>
                </div>
              </div>

              {/* DL Image Strip */}
              <div className="space-y-1.5 pt-1">
                <span className="text-[10.5px] font-bold text-slate-600 uppercase tracking-wider block">License Photo</span>
                {licenseImage ? (
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedDocImage({
                        title: `Driving License - ${licenseNumber}`,
                        url: licenseImage,
                      })
                    }
                    className="w-full p-2 bg-slate-50 hover:bg-slate-100/80 border border-slate-200 hover:border-slate-300 rounded-xl flex items-center justify-between gap-2.5 text-left transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={licenseImage}
                        alt="Driving License"
                        className="w-12 h-9 rounded-lg object-cover border border-slate-200 shrink-0 bg-white"
                      />
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-slate-900 block truncate">DL Document</span>
                        <span className="text-[11px] font-medium text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 shrink-0" /> Uploaded
                        </span>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 bg-white border border-slate-200 group-hover:border-indigo-300 group-hover:bg-indigo-50 text-slate-700 group-hover:text-indigo-700 rounded-lg text-[11px] font-semibold flex items-center gap-1 shrink-0 transition-colors shadow-2xs">
                      <ZoomIn className="w-3.5 h-3.5" /> Preview
                    </span>
                  </button>
                ) : (
                  <div className="p-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 flex items-center justify-between text-xs text-slate-500 font-medium">
                    <span>No photo uploaded</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Card 2: Aadhaar Card Details */}
          <div className="card-white p-5 space-y-4 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h3 className="font-bold text-slate-800 text-[11px] uppercase tracking-wider flex items-center gap-2">
                  <User className="w-3.5 h-3.5 text-sky-600" /> Aadhaar Card
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border ${aadhaarNumber || aadhaarFront
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                >
                  {aadhaarNumber || aadhaarFront ? 'Uploaded' : 'Not Uploaded'}
                </span>
              </div>

              <div className="divide-y divide-slate-100 text-xs">
                <div className="py-2 first:pt-0 flex justify-between items-center gap-2">
                  <span className="text-slate-600 font-semibold">Document:</span>
                  <span className="font-bold text-slate-900 text-[13px]">Aadhaar Card</span>
                </div>
                <div className="py-2 last:pb-0 flex justify-between items-center gap-2">
                  <span className="text-slate-600 font-semibold">Aadhaar #:</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold font-mono text-slate-900 text-[13px]">
                      {aadhaarNumber || 'Not provided'}
                    </span>
                    {aadhaarNumber && (
                      <button
                        type="button"
                        onClick={() => copyToClipboard(aadhaarNumber, 'aadhaar')}
                        className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 cursor-pointer transition-colors"
                        title="Copy Aadhaar Number"
                      >
                        {copiedField === 'aadhaar' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Aadhaar Images: Front & Back Strips */}
              <div className="space-y-1.5 pt-1">
                <span className="text-[10.5px] font-bold text-slate-600 uppercase tracking-wider block">Aadhaar Photos</span>
                {aadhaarFront || aadhaarBack ? (
                  <div className="flex flex-col gap-2">
                    {aadhaarFront && (
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedDocImage({
                            title: `Aadhaar Card (Front) - ${aadhaarNumber || driver.name}`,
                            url: aadhaarFront,
                          })
                        }
                        className="w-full p-2 bg-slate-50 hover:bg-slate-100/80 border border-slate-200 hover:border-slate-300 rounded-xl flex items-center justify-between gap-2.5 text-left transition-all cursor-pointer group"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={aadhaarFront}
                            alt="Aadhaar Front"
                            className="w-12 h-9 rounded-lg object-cover border border-slate-200 shrink-0 bg-white"
                          />
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-slate-900 block truncate">Front Side</span>
                            <span className="text-[11px] font-medium text-emerald-700 flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 shrink-0" /> Uploaded
                            </span>
                          </div>
                        </div>
                        <span className="px-2.5 py-1 bg-white border border-slate-200 group-hover:border-indigo-300 group-hover:bg-indigo-50 text-slate-700 group-hover:text-indigo-700 rounded-lg text-[11px] font-semibold flex items-center gap-1 shrink-0 transition-colors shadow-2xs">
                          <ZoomIn className="w-3.5 h-3.5" /> Preview
                        </span>
                      </button>
                    )}

                    {aadhaarBack && (
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedDocImage({
                            title: `Aadhaar Card (Back) - ${aadhaarNumber || driver.name}`,
                            url: aadhaarBack,
                          })
                        }
                        className="w-full p-2 bg-slate-50 hover:bg-slate-100/80 border border-slate-200 hover:border-slate-300 rounded-xl flex items-center justify-between gap-2.5 text-left transition-all cursor-pointer group"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={aadhaarBack}
                            alt="Aadhaar Back"
                            className="w-12 h-9 rounded-lg object-cover border border-slate-200 shrink-0 bg-white"
                          />
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-slate-900 block truncate">Back Side</span>
                            <span className="text-[11px] font-medium text-emerald-700 flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 shrink-0" /> Uploaded
                            </span>
                          </div>
                        </div>
                        <span className="px-2.5 py-1 bg-white border border-slate-200 group-hover:border-indigo-300 group-hover:bg-indigo-50 text-slate-700 group-hover:text-indigo-700 rounded-lg text-[11px] font-semibold flex items-center gap-1 shrink-0 transition-colors shadow-2xs">
                          <ZoomIn className="w-3.5 h-3.5" /> Preview
                        </span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="p-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 flex items-center justify-between text-xs text-slate-500 font-medium">
                    <span>No Aadhaar photos uploaded</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Card 3: PAN Card Details */}
          <div className="card-white p-5 space-y-4 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h3 className="font-bold text-slate-800 text-[11px] uppercase tracking-wider flex items-center gap-2">
                  <CreditCard className="w-3.5 h-3.5 text-blue-600" /> PAN Card
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border ${panNumber || panImage
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                >
                  {panNumber || panImage ? 'Uploaded' : 'Not Uploaded'}
                </span>
              </div>

              <div className="divide-y divide-slate-100 text-xs">
                <div className="py-2 first:pt-0 flex justify-between items-center gap-2">
                  <span className="text-slate-600 font-semibold">Document:</span>
                  <span className="font-bold text-slate-900 text-[13px]">PAN Card</span>
                </div>
                <div className="py-2 last:pb-0 flex justify-between items-center gap-2">
                  <span className="text-slate-600 font-semibold">PAN #:</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold font-mono text-slate-900 text-[13px] uppercase">
                      {panNumber || 'Not provided'}
                    </span>
                    {panNumber && (
                      <button
                        type="button"
                        onClick={() => copyToClipboard(panNumber, 'pan')}
                        className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 cursor-pointer transition-colors"
                        title="Copy PAN Number"
                      >
                        {copiedField === 'pan' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* PAN Card Image Strip */}
              <div className="space-y-1.5 pt-1">
                <span className="text-[10.5px] font-bold text-slate-600 uppercase tracking-wider block">PAN Card Photo</span>
                {panImage ? (
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedDocImage({
                        title: `PAN Card - ${panNumber || driver.name}`,
                        url: panImage,
                      })
                    }
                    className="w-full p-2 bg-slate-50 hover:bg-slate-100/80 border border-slate-200 hover:border-slate-300 rounded-xl flex items-center justify-between gap-2.5 text-left transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={panImage}
                        alt="PAN Card"
                        className="w-12 h-9 rounded-lg object-cover border border-slate-200 shrink-0 bg-white"
                      />
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-slate-900 block truncate">PAN Document</span>
                        <span className="text-[11px] font-medium text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 shrink-0" /> Uploaded
                        </span>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 bg-white border border-slate-200 group-hover:border-indigo-300 group-hover:bg-indigo-50 text-slate-700 group-hover:text-indigo-700 rounded-lg text-[11px] font-semibold flex items-center gap-1 shrink-0 transition-colors shadow-2xs">
                      <ZoomIn className="w-3.5 h-3.5" /> Preview
                    </span>
                  </button>
                ) : (
                  <div className="p-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 flex items-center justify-between text-xs text-slate-500 font-medium">
                    <span>No PAN photo uploaded</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Optional Card 4: Passport Details (if available) */}
          {(passportId || passportImage) && (
            <div className="card-white p-5 space-y-4 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <h3 className="font-bold text-slate-800 text-[11px] uppercase tracking-wider flex items-center gap-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-600" /> Passport
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                    Uploaded
                  </span>
                </div>

                <div className="divide-y divide-slate-100 text-xs">
                  <div className="py-2 first:pt-0 flex justify-between items-center gap-2">
                    <span className="text-slate-600 font-semibold">Document:</span>
                    <span className="font-bold text-slate-900 text-[13px]">Passport</span>
                  </div>
                  <div className="py-2 last:pb-0 flex justify-between items-center gap-2">
                    <span className="text-slate-600 font-semibold">Passport #:</span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold font-mono text-slate-900 text-[13px] uppercase">
                        {passportId || 'Not provided'}
                      </span>
                      {passportId && (
                        <button
                          type="button"
                          onClick={() => copyToClipboard(passportId, 'passport')}
                          className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 cursor-pointer transition-colors"
                          title="Copy Passport Number"
                        >
                          {copiedField === 'passport' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {passportImage ? (
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[10.5px] font-bold text-slate-600 uppercase tracking-wider block">Passport Photo</span>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedDocImage({
                          title: `Passport - ${passportId || driver.name}`,
                          url: passportImage,
                        })
                      }
                      className="w-full p-2 bg-slate-50 hover:bg-slate-100/80 border border-slate-200 hover:border-slate-300 rounded-xl flex items-center justify-between gap-2.5 text-left transition-all cursor-pointer group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={passportImage}
                          alt="Passport"
                          className="w-12 h-9 rounded-lg object-cover border border-slate-200 shrink-0 bg-white"
                        />
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-slate-900 block truncate">Passport Document</span>
                          <span className="text-[11px] font-medium text-emerald-700 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 shrink-0" /> Uploaded
                          </span>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 bg-white border border-slate-200 group-hover:border-indigo-300 group-hover:bg-indigo-50 text-slate-700 group-hover:text-indigo-700 rounded-lg text-[11px] font-semibold flex items-center gap-1 shrink-0 transition-colors shadow-2xs">
                        <ZoomIn className="w-3.5 h-3.5" /> Preview
                      </span>
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* SECTION 2: Banking & Subscription Passes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Card: Bank Details & Payout */}
        <div className="card-white p-5 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="font-bold text-slate-800 text-[11px] uppercase tracking-wider flex items-center gap-2">
                <Landmark className="w-3.5 h-3.5 text-indigo-600" /> Bank &amp; Payout
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                {driver.bankDetails?.status || 'Active'}
              </span>
            </div>

            <div className="space-y-4 text-xs">
              <div className="divide-y divide-slate-100">
                <div className="py-2 first:pt-0 flex justify-between items-center gap-2">
                  <span className="text-slate-600 font-semibold">Bank Name:</span>
                  <span className="font-bold text-slate-900 text-[13px]">{driver.bankDetails?.bankName || 'HDFC Bank'}</span>
                </div>
                <div className="py-2 flex justify-between items-center gap-2">
                  <span className="text-slate-600 font-semibold">A/C Holder:</span>
                  <span className="font-bold text-slate-900 text-[13px] truncate max-w-[220px]">{driver.bankDetails?.accountHolderName || driver.name}</span>
                </div>
                <div className="py-2 flex justify-between items-center gap-2">
                  <span className="text-slate-600 font-semibold">Account #:</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-bold text-slate-900 text-[13px]">{driver.bankDetails?.accountNumber || '50100482910482'}</span>
                    {driver.bankDetails?.accountNumber && (
                      <button
                        type="button"
                        onClick={() => copyToClipboard(driver.bankDetails!.accountNumber, 'acc')}
                        className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 cursor-pointer transition-colors"
                        title="Copy Account Number"
                      >
                        {copiedField === 'acc' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      </button>
                    )}
                  </div>
                </div>
                <div className="py-2 flex justify-between items-center gap-2">
                  <span className="text-slate-600 font-semibold">IFSC Code:</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-bold text-slate-900 text-[13px] uppercase">{driver.bankDetails?.ifscCode || 'HDFC0001234'}</span>
                    {driver.bankDetails?.ifscCode && (
                      <button
                        type="button"
                        onClick={() => copyToClipboard(driver.bankDetails!.ifscCode, 'ifsc')}
                        className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 cursor-pointer transition-colors"
                        title="Copy IFSC"
                      >
                        {copiedField === 'ifsc' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      </button>
                    )}
                  </div>
                </div>
                <div className="py-2 last:pb-0 flex justify-between items-center gap-2">
                  <span className="text-slate-600 font-semibold">UPI ID:</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-emerald-700 font-bold text-[13px]">{driver.bankDetails?.upiId || `${driver.phone}@upi`}</span>
                    {driver.bankDetails?.upiId && (
                      <button
                        type="button"
                        onClick={() => copyToClipboard(driver.bankDetails!.upiId!, 'upi')}
                        className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 cursor-pointer transition-colors"
                        title="Copy UPI ID"
                      >
                        {copiedField === 'upi' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {driver.bankDetails?.passbookImage ? (
                <div className="space-y-1.5 pt-1">
                  <span className="text-[10.5px] font-bold text-slate-600 uppercase tracking-wider block">Passbook / Cheque</span>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedDocImage({
                        title: `Bank Passbook - ${driver.bankDetails?.bankName}`,
                        url: driver.bankDetails.passbookImage,
                      })
                    }
                    className="w-full p-2 bg-slate-50 hover:bg-slate-100/80 border border-slate-200 hover:border-slate-300 rounded-xl flex items-center justify-between gap-2.5 text-left transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={driver.bankDetails.passbookImage}
                        alt="Bank Passbook"
                        className="w-12 h-9 rounded-lg object-cover border border-slate-200 shrink-0 bg-white"
                      />
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-slate-900 block truncate">Passbook / Cheque</span>
                        <span className="text-[11px] font-medium text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 shrink-0" /> Uploaded
                        </span>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 bg-white border border-slate-200 group-hover:border-indigo-300 group-hover:bg-indigo-50 text-slate-700 group-hover:text-indigo-700 rounded-lg text-[11px] font-semibold flex items-center gap-1 shrink-0 transition-colors shadow-2xs">
                      <ZoomIn className="w-3.5 h-3.5" /> Preview
                    </span>
                  </button>
                </div>
              ) : (
                <div className="p-2.5 bg-emerald-50/70 border border-emerald-200/80 rounded-xl flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="text-xs text-emerald-900 font-semibold">Bank account linked for automatic weekly settlements</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Card: Subscription Pass Status */}
        <div className="card-white p-5 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="font-bold text-slate-800 text-[11px] uppercase tracking-wider flex items-center gap-2">
                <Award className={`w-3.5 h-3.5 ${driver.subscription.status === 'Active'
                  ? 'text-emerald-600'
                  : driver.subscription.status === 'Expiring Soon'
                    ? 'text-amber-600'
                    : driver.subscription.status === 'Expired'
                      ? 'text-rose-600'
                      : 'text-slate-500'
                  }`} /> Subscription Pass Status
              </h3>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border ${driver.subscription.status === 'Active'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : driver.subscription.status === 'Expiring Soon'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : driver.subscription.status === 'Expired'
                      ? 'bg-rose-50 text-rose-800 border-rose-200'
                      : 'bg-slate-100 text-slate-700 border-slate-200'
                  }`}
              >
                {driver.subscription.status}
              </span>
            </div>

            {driver.subscription.status !== 'None' ? (
              <div className="divide-y divide-slate-100 text-xs">
                <div className="py-2 first:pt-0 flex justify-between items-center gap-2">
                  <span className="text-slate-600 font-semibold">Plan Name:</span>
                  <span className="font-bold text-slate-900 text-[13px]">{driver.subscription.planName}</span>
                </div>

                <div className="py-2 flex justify-between items-center gap-2">
                  <span className="text-slate-600 font-semibold">Valid Period:</span>
                  <span className="font-bold text-slate-900 text-xs">
                    {driver.subscription.startDate} — {driver.subscription.expiryDate}
                  </span>
                </div>

                <div className="py-2 flex justify-between items-center gap-2">
                  <span className="text-slate-600 font-semibold">Validity Status:</span>
                  <span className={`font-bold text-xs ${driver.subscription.status === 'Active'
                    ? 'text-emerald-700'
                    : driver.subscription.status === 'Expiring Soon'
                      ? 'text-amber-700'
                      : driver.subscription.status === 'Expired'
                        ? 'text-rose-700'
                        : 'text-slate-700'
                    }`}>
                    {driver.subscription.status === 'Expired'
                      ? 'Pass Expired — Renewal Required'
                      : `${driver.subscription.daysRemaining} days remaining`}
                  </span>
                </div>

                <div className="py-2 flex justify-between items-center gap-2">
                  <span className="text-slate-600 font-semibold">Local City Trips:</span>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${driver.subscription.localEligible
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}>
                    {driver.subscription.localEligible ? 'Eligible ✓' : 'Blocked ✕'}
                  </span>
                </div>

                <div className="py-2 last:pb-0 flex justify-between items-center gap-2">
                  <span className="text-slate-600 font-semibold">Outstation Trips:</span>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${driver.subscription.outstationEligible
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}>
                    {driver.subscription.outstationEligible ? 'Eligible ✓' : 'Blocked ✕'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-center space-y-1.5 text-xs">
                <p className="font-bold text-rose-800">No active subscription pass found</p>
                <p className="text-[11px] text-rose-700 font-medium">
                  Driver must purchase a pass to receive booking dispatch requests.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* FULL WIDTH: Driver Orders & Trip History Table using Global DataTable */}
      <div className="space-y-3 w-full">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
          <div>
            <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <Car className="w-5 h-5 text-primary" /> Driver Orders & Trip History
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Detailed ledger of all completed, in-progress, and cancelled customer bookings
            </p>
          </div>
        </div>

        <DataTable<any>
          columns={tripColumns}
          data={filteredTrips}
          keyExtractor={(trip) => trip.id || trip._id || trip.bookingNumber || String(Math.random())}
          pageSize={bookingsPagination?.limit || 5}
          pageSizeOptions={[5, 10, 20, 50]}
          isLoading={isBookingsLoading}
          emptyMessage="No trip records found for the selected filter option."
          searchPlaceholder="Search booking ref, customer, vehicle..."
          serverSearch={true}
          searchValue={tripSearchQuery}
          onSearchChange={(val) => {
            setTripSearchQuery(val);
          }}
          // headerActions={
          //   <div className="flex items-center gap-1.5 bg-stone-100 p-1 rounded-lg border border-stone-200 text-xs">
          //     <button
          //       type="button"
          //       onClick={() => handleTripFilterChange('all')}
          //       className={`px-2.5 py-1 rounded-md font-bold transition-all cursor-pointer ${tripFilter === 'all'
          //           ? 'bg-primary text-white shadow-xs'
          //           : 'text-slate-600 hover:text-slate-900 hover:bg-stone-200/60'
          //         }`}
          //     >
          //       All ({bookingsPagination?.total ?? driver.totalBookings ?? filteredTrips.length})
          //     </button>
          //     <button
          //       type="button"
          //       onClick={() => handleTripFilterChange('completed')}
          //       className={`px-2.5 py-1 rounded-md font-bold transition-all cursor-pointer ${tripFilter === 'completed'
          //           ? 'bg-primary text-white shadow-xs'
          //           : 'text-slate-600 hover:text-slate-900 hover:bg-stone-200/60'
          //         }`}
          //     >
          //       Completed ({driver.completedBookings ?? 0})
          //     </button>
          //     <button
          //       type="button"
          //       onClick={() => handleTripFilterChange('active')}
          //       className={`px-2.5 py-1 rounded-md font-bold transition-all cursor-pointer ${tripFilter === 'active'
          //           ? 'bg-primary text-white shadow-xs'
          //           : 'text-slate-600 hover:text-slate-900 hover:bg-stone-200/60'
          //         }`}
          //     >
          //       Active ({driver.activeBookings ?? 0})
          //     </button>
          //     <button
          //       type="button"
          //       onClick={() => handleTripFilterChange('cancelled')}
          //       className={`px-2.5 py-1 rounded-md font-bold transition-all cursor-pointer ${tripFilter === 'cancelled'
          //           ? 'bg-primary text-white shadow-xs'
          //           : 'text-slate-600 hover:text-slate-900 hover:bg-stone-200/60'
          //         }`}
          //     >
          //       Cancelled ({driver.cancelledBookings ?? 0})
          //     </button>
          //   </div>
          // }
          serverPagination={
            bookingsPagination
              ? {
                currentPage: bookingsPagination.page,
                totalPages: bookingsPagination.totalPages,
                totalItems: bookingsPagination.total,
                onPageChange: (newPage) => handlePageChange(newPage),
                onPageSizeChange: (newLimit) => handlePageSizeChange(newLimit),
              }
              : undefined
          }
        />
      </div>

      {/* DOCUMENT IMAGE PREVIEW MODAL */}
      <Modal
        isOpen={!!selectedDocImage}
        onClose={() => setSelectedDocImage(null)}
        title={selectedDocImage?.title || 'Verification Document Preview'}
        subtitle="Full high-resolution document image verification"
        icon={ShieldCheck}
      >
        <div className="space-y-4 text-center">
          <div className="max-h-[70vh] overflow-hidden rounded-lg border border-stone-200 bg-stone-900 flex items-center justify-center p-2">
            <img
              src={selectedDocImage?.url}
              alt={selectedDocImage?.title}
              className="max-w-full max-h-[65vh] object-contain rounded"
            />
          </div>
          <button
            onClick={() => setSelectedDocImage(null)}
            className="px-5 py-2 bg-stone-800 hover:bg-slate-900 text-white font-bold text-xs rounded-lg transition-all"
          >
            Close Document Preview
          </button>
        </div>
      </Modal>
    </div>
  );
}

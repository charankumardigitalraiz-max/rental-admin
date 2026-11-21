'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import DataTable, { Column } from '@/components/ui/DataTable';
import { useToast } from '@/context/ToastContext';
import {
  ScanFace,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  MapPin,
  Smartphone,
  Eye,
  RefreshCw,
  Ban,
  ShieldCheck,
  ShieldAlert,
  X,
  ExternalLink,
  Camera,
  Check,
  Filter,
  ChevronDown,
  Calendar,
} from 'lucide-react';

export interface DutyVerificationRecord {
  id: string;
  driverId: string;
  driverName: string;
  driverPhone: string;
  driverAvatar: string;
  vehicleType: string;
  vehiclePlate: string;
  kycPhoto: string;
  liveSelfie: string;
  faceMatchScore: number; // e.g. 96 (%)
  livenessPassed: boolean;
  status: 'Verified' | 'Under Review' | 'Mismatch Flagged' | 'Duty Blocked';
  date?: string;
  dutyStartTime: string;
  timestamp: string;
  location: string;
  gpsCoordinates: string;
  deviceModel: string;
  ipAddress: string;
  appVersion: string;
  adminNotes?: string;
}

const INITIAL_RECORDS: DutyVerificationRecord[] = [
  {
    id: 'dvr-101',
    driverId: 'DRV-8492',
    driverName: 'Vikram Singh',
    driverPhone: '+91 91234 56789',
    driverAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    vehicleType: 'Sedan (Manual)',
    vehiclePlate: 'KA-01-MJ-4921',
    kycPhoto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80',
    liveSelfie: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=600&q=80',
    faceMatchScore: 97,
    livenessPassed: true,
    status: 'Verified',
    dutyStartTime: '08:15 AM',
    timestamp: 'Today, Nov 21, 2026 - 08:15 AM',
    location: 'Indiranagar 100ft Road, Bangalore',
    gpsCoordinates: '12.9716° N, 77.6412° E',
    deviceModel: 'Samsung Galaxy S23 (Android 14)',
    ipAddress: '157.49.12.84',
    appVersion: 'v2.4.1 (Build 192)',
  },
  {
    id: 'dvr-102',
    driverId: 'DRV-7319',
    driverName: 'Rajesh Kumar Verma',
    driverPhone: '+91 98765 12345',
    driverAvatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=200&q=80',
    vehicleType: 'SUV (Automatic)',
    vehiclePlate: 'KA-04-NB-1182',
    kycPhoto: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=600&q=80',
    liveSelfie: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=600&q=80',
    faceMatchScore: 71,
    livenessPassed: true,
    status: 'Under Review',
    dutyStartTime: '08:30 AM',
    timestamp: 'Today, Nov 21, 2026 - 08:30 AM',
    location: 'Koramangala 5th Block, Bangalore',
    gpsCoordinates: '12.9352° N, 77.6245° E',
    deviceModel: 'OnePlus 11R (Android 14)',
    ipAddress: '49.37.188.23',
    appVersion: 'v2.4.1 (Build 192)',
    adminNotes: 'Lighting was dim; manual verification suggested.',
  },
  {
    id: 'dvr-103',
    driverId: 'DRV-9104',
    driverName: 'Mohammed Zeeshan',
    driverPhone: '+91 97412 88301',
    driverAvatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=200&q=80',
    vehicleType: 'Luxury (BMW/Audi)',
    vehiclePlate: 'KA-05-MK-9901',
    kycPhoto: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=600&q=80',
    liveSelfie: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80',
    faceMatchScore: 28,
    livenessPassed: true,
    status: 'Mismatch Flagged',
    dutyStartTime: '08:42 AM',
    timestamp: 'Today, Nov 21, 2026 - 08:42 AM',
    location: 'HSR Layout Sector 2, Bangalore',
    gpsCoordinates: '12.9121° N, 77.6446° E',
    deviceModel: 'Vivo V29 Pro (Android 13)',
    ipAddress: '106.51.72.19',
    appVersion: 'v2.4.0 (Build 188)',
    adminNotes: 'Severe facial mismatch. Potential proxy driver detected.',
  },
  {
    id: 'dvr-104',
    driverId: 'DRV-6623',
    driverName: 'Sunil Gowda',
    driverPhone: '+91 99001 44521',
    driverAvatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=200&q=80',
    vehicleType: 'Hatchback (Manual)',
    vehiclePlate: 'KA-03-AA-3320',
    kycPhoto: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=600&q=80',
    liveSelfie: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=600&q=80',
    faceMatchScore: 98,
    livenessPassed: true,
    status: 'Verified',
    dutyStartTime: '07:50 AM',
    timestamp: 'Today, Nov 21, 2026 - 07:50 AM',
    location: 'Whitefield Main Road, Bangalore',
    gpsCoordinates: '12.9698° N, 77.7500° E',
    deviceModel: 'Realme GT Neo 3 (Android 13)',
    ipAddress: '122.171.18.91',
    appVersion: 'v2.4.1 (Build 192)',
  },
  {
    id: 'dvr-105',
    driverId: 'DRV-5512',
    driverName: 'Prakash Rao',
    driverPhone: '+91 94480 32190',
    driverAvatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=200&q=80',
    vehicleType: 'Sedan (Automatic)',
    vehiclePlate: 'KA-51-MD-7711',
    kycPhoto: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=600&q=80',
    liveSelfie: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=600&q=80',
    faceMatchScore: 95,
    livenessPassed: true,
    status: 'Verified',
    dutyStartTime: '08:05 AM',
    timestamp: 'Today, Nov 21, 2026 - 08:05 AM',
    location: 'Bellandur EcoSpace, Bangalore',
    gpsCoordinates: '12.9260° N, 77.6762° E',
    deviceModel: 'Redmi Note 12 Pro (Android 13)',
    ipAddress: '157.48.91.102',
    appVersion: 'v2.4.1 (Build 192)',
  },
  {
    id: 'dvr-106',
    driverId: 'DRV-4429',
    driverName: 'Anil Murthy',
    driverPhone: '+91 98860 77412',
    driverAvatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=200&q=80',
    vehicleType: 'SUV (Automatic)',
    vehiclePlate: 'KA-02-HH-4519',
    kycPhoto: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=600&q=80',
    liveSelfie: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=600&q=80',
    faceMatchScore: 31,
    livenessPassed: false,
    status: 'Duty Blocked',
    dutyStartTime: '07:15 AM',
    timestamp: 'Today, Nov 21, 2026 - 07:15 AM',
    location: 'Majestic City Railway Station, Bangalore',
    gpsCoordinates: '12.9774° N, 77.5708° E',
    deviceModel: 'Samsung Galaxy A53 (Android 13)',
    ipAddress: '49.207.19.4',
    appVersion: 'v2.4.1 (Build 192)',
    adminNotes: 'Blocked by Admin: Face mismatch and liveness check failed.',
  },
  {
    id: 'dvr-107',
    driverId: 'DRV-3310',
    driverName: 'Suresh Patil',
    driverPhone: '+91 97311 22890',
    driverAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
    vehicleType: 'Luxury (Mercedes/Jaguar)',
    vehiclePlate: 'KA-01-EE-9009',
    kycPhoto: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=600&q=80',
    liveSelfie: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=600&q=80',
    faceMatchScore: 99,
    livenessPassed: true,
    status: 'Verified',
    dutyStartTime: '09:00 AM',
    timestamp: 'Today, Nov 21, 2026 - 09:00 AM',
    location: 'UB City Vittal Mallya Road, Bangalore',
    gpsCoordinates: '12.9719° N, 77.5958° E',
    deviceModel: 'iPhone 13 Pro (iOS 17.5)',
    ipAddress: '157.49.200.12',
    appVersion: 'v2.4.1 (Build 192)',
  },
];

export default function DutyVerificationsView() {
  const { toast } = useToast();
  const [records, setRecords] = useState<DutyVerificationRecord[]>(INITIAL_RECORDS);
  const [statusFilter, setStatusFilter] = useState<'All' | 'Under Review' | 'Verified' | 'Blocked'>('All');
  const [selectedRecord, setSelectedRecord] = useState<DutyVerificationRecord | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Filtered records
  const filteredData = records.filter((r) => {
    if (statusFilter === 'All') return true;
    if (statusFilter === 'Under Review') return r.status === 'Under Review' || r.status === 'Mismatch Flagged';
    if (statusFilter === 'Verified') return r.status === 'Verified';
    if (statusFilter === 'Blocked') return r.status === 'Duty Blocked';
    return true;
  });

  // Metrics
  const totalCount = records.length;
  const verifiedCount = records.filter((r) => r.status === 'Verified').length;
  const reviewCount = records.filter(
    (r) => r.status === 'Under Review' || r.status === 'Mismatch Flagged'
  ).length;
  const blockedCount = records.filter((r) => r.status === 'Duty Blocked').length;

  // Actions
  const handleApprove = (recordId: string, driverName: string) => {
    setRecords((prev) =>
      prev.map((r) => (r.id === recordId ? { ...r, status: 'Verified' } : r))
    );
    toast.success('Duty Approved', `${driverName} is verified and can now receive orders.`);
    if (selectedRecord?.id === recordId) {
      setSelectedRecord((prev) => (prev ? { ...prev, status: 'Verified' } : null));
    }
  };

  const handleBlock = (recordId: string, driverName: string) => {
    setRecords((prev) =>
      prev.map((r) => (r.id === recordId ? { ...r, status: 'Duty Blocked' } : r))
    );
    toast.error('Duty Blocked', `${driverName}'s duty has been blocked due to face mismatch.`);
    if (selectedRecord?.id === recordId) {
      setSelectedRecord((prev) => (prev ? { ...prev, status: 'Duty Blocked' } : null));
    }
  };

  const handleRequestRetake = (recordId: string, driverName: string) => {
    toast.info(
      'Retake Requested',
      `Prompt sent to ${driverName}'s driver app to capture a fresh selfie.`
    );
    setIsModalOpen(false);
  };

  const handleOpenModal = (record: DutyVerificationRecord) => {
    setSelectedRecord(record);
    setIsModalOpen(true);
  };

  // Define Columns for DataTable
  const columns: Column<DutyVerificationRecord>[] = [
    {
      key: 'driverId',
      header: 'Driver ID',
      className: 'w-[120px]',
      render: (r) => (
        <span className="font-mono text-xs font-semibold text-slate-900 whitespace-nowrap min-w-[90px] inline-block">
          {r.driverId}
        </span>
      ),
    },
    {
      key: 'driver',
      header: 'Driver',
      render: (r) => (
        <Link
          href={`/admin/drivers/${r.driverId}`}
          className="flex items-center gap-2.5 group cursor-pointer"
          title="View full driver profile"
        >
          <img
            src={r.driverAvatar}
            alt={r.driverName}
            className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0 group-hover:ring-2 group-hover:ring-[#023526]/20 transition-all"
          />
          <span className="font-semibold text-slate-800 text-xs truncate group-hover:text-[#023526] group-hover:underline underline-offset-2 transition-colors">
            {r.driverName}
          </span>
        </Link>
      ),
    },

    {
      key: 'comparison',
      header: 'Face Check',
      render: (r) => (
        <div
          onClick={() => handleOpenModal(r)}
          className="flex items-center gap-2 cursor-pointer group"
          title="Click to view full photo comparison"
        >
          {/* KYC Registered Photo */}
          <div className="relative">
            <img
              src={r.kycPhoto}
              alt="KYC"
              className="w-10 h-10 rounded-lg object-cover border border-slate-300 group-hover:border-slate-500 transition-colors"
            />
            <span className="absolute -bottom-1 -right-1 px-1 py-0.2 text-[8.5px] font-semibold bg-slate-800 text-white rounded">
              KYC
            </span>
          </div>

          <span className="text-slate-400 font-bold text-xs">➔</span>

          {/* Live Duty Selfie */}
          <div className="relative">
            <img
              src={r.liveSelfie}
              alt="Live Selfie"
              className={`w-10 h-10 rounded-lg object-cover border-2 transition-all ${r.faceMatchScore >= 85
                ? 'border-emerald-500 ring-2 ring-emerald-100'
                : r.faceMatchScore >= 60
                  ? 'border-amber-500 ring-2 ring-amber-100'
                  : 'border-rose-500 ring-2 ring-rose-100'
                }`}
            />
            <span
              className={`absolute -bottom-1 -right-1 px-1 py-0.2 text-[8.5px] font-semibold text-white rounded flex items-center gap-0.5 ${r.faceMatchScore >= 85
                ? 'bg-emerald-600'
                : r.faceMatchScore >= 60
                  ? 'bg-amber-600'
                  : 'bg-rose-600'
                }`}
            >
              <Camera className="w-2.5 h-2.5" />
              Live
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'matchScore',
      header: 'AI Match Score',
      render: (r) => {
        let badgeColor = 'bg-emerald-50 text-emerald-800 border-emerald-200';
        let barColor = 'bg-emerald-500';
        let Icon = CheckCircle2;

        if (r.faceMatchScore < 60) {
          badgeColor = 'bg-rose-50 text-rose-800 border-rose-200';
          barColor = 'bg-rose-500';
          Icon = XCircle;
        } else if (r.faceMatchScore < 85) {
          badgeColor = 'bg-amber-50 text-amber-800 border-amber-200';
          barColor = 'bg-amber-500';
          Icon = AlertTriangle;
        }

        return (
          <div className="space-y-1 min-w-[110px]">
            <div className="flex items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${badgeColor}`}
              >
                <Icon className="w-3 h-3" />
                <span>{r.faceMatchScore}% Match</span>
              </span>
            </div>
            {/* Progress bar */}
            <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${barColor}`}
                style={{ width: `${r.faceMatchScore}%` }}
              />
            </div>
          </div>
        );
      },
    },
    {
      key: 'dutyDateTime',
      header: 'Date & Time',
      render: (r) => (
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>{r.date || '21 Nov 2026'}</span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
            <Clock className="w-3 h-3 text-slate-400 shrink-0" />
            <span>{r.dutyStartTime}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => {
        let badgeStyle = 'bg-emerald-50 text-emerald-800 border-emerald-200';
        if (r.status === 'Under Review') {
          badgeStyle = 'bg-amber-50 text-amber-800 border-amber-200';
        } else if (r.status === 'Mismatch Flagged') {
          badgeStyle = 'bg-rose-50 text-rose-800 border-rose-200';
        } else if (r.status === 'Duty Blocked') {
          badgeStyle = 'bg-slate-100 text-slate-700 border-slate-300';
        }

        return (
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold border ${badgeStyle}`}
          >
            {r.status}
          </span>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="flex items-center justify-end gap-1.5">
          {/* View Details / All Historical Logs Button */}
          <Link
            href={`/admin/drivers/duty-verifications/${r.driverId}`}
            className="p-1.5 text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200/80 rounded-md transition-all shadow-2xs cursor-pointer"
            title="View All Duty Login Logs & History"
          >
            <Eye className="w-3.5 h-3.5" />
          </Link>

          {/* Quick Approve (if not already verified) */}
          {r.status !== 'Verified' && (
            <button
              onClick={() => handleApprove(r.id, r.driverName)}
              className="p-1.5 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 rounded-md transition-all shadow-2xs cursor-pointer"
              title="Approve Duty"
            >
              <Check className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Quick Block (if not already blocked) */}
          {r.status !== 'Duty Blocked' && (
            <button
              onClick={() => handleBlock(r.id, r.driverName)}
              className="p-1.5 text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200/80 rounded-md transition-all shadow-2xs cursor-pointer"
              title="Block Duty"
            >
              <Ban className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {/* 4 Summary Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Total Today */}
        <div
          // onClick={() => setStatusFilter('All')}
          className={`card-white p-3.5 border transition-all cursor-pointer shadow-2xs ${statusFilter === 'All'
            ? 'border-[#023526] ring-1 ring-[#023526]/20'
            : 'border-slate-200/80 hover:border-slate-300'
            }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Duty Logins</span>
            <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
              <ScanFace className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-slate-900 tracking-tight">{totalCount}</div>
        </div>

        {/* Verified & Active */}
        <div
          // onClick={() => setStatusFilter('Verified')}
          className={`card-white p-3.5 border transition-all cursor-pointer shadow-2xs ${statusFilter === 'Verified'
            ? 'border-emerald-600 ring-1 ring-emerald-600/20'
            : 'border-slate-200/80 hover:border-slate-300'
            }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Verified & Active</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <ShieldCheck className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 tracking-tight">{verifiedCount}</div>
        </div>

        {/* Needs Review / Mismatch */}
        <div
          // onClick={() => setStatusFilter('Under Review')}
          className={`card-white p-3.5 border transition-all cursor-pointer shadow-2xs ${statusFilter === 'Under Review'
            ? 'border-amber-600 ring-1 ring-amber-600/20'
            : 'border-slate-200/80 hover:border-slate-300'
            }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">Review / Flagged</span>
            <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center">
              <ShieldAlert className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-amber-700 tracking-tight">{reviewCount}</div>
        </div>

        {/* Duty Blocked */}
        <div
          // onClick={() => setStatusFilter('Blocked')}
          className={`card-white p-3.5 border transition-all cursor-pointer shadow-2xs ${statusFilter === 'Blocked'
            ? 'border-rose-600 ring-1 ring-rose-600/20'
            : 'border-slate-200/80 hover:border-slate-300'
            }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-800">Duty Blocked</span>
            <div className="w-7 h-7 rounded-lg bg-rose-100 text-rose-800 flex items-center justify-center">
              <Ban className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-rose-700 tracking-tight">{blockedCount}</div>
        </div>
      </div>

      {/* Global DataTable */}
      <DataTable
        columns={columns}
        data={filteredData}
        keyExtractor={(item) => item.id}
        pageSize={10}
        pageSizeOptions={[5, 10, 20]}
        searchPlaceholder="Search driver, phone, location, or vehicle..."
        emptyMessage={
          <div className="py-12 text-center text-slate-400">
            <ScanFace className="w-8 h-8 mx-auto mb-2 text-slate-300" />
            <p className="text-xs font-semibold text-slate-600">No duty verification records found</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Drivers will appear here when they take a live selfie before going online.
            </p>
          </div>
        }
        headerActions={
          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'All' | 'Under Review' | 'Verified' | 'Blocked')
              }
              className="appearance-none bg-white border border-slate-300 text-slate-800 text-xs font-semibold rounded-lg pl-8 pr-8 py-2 hover:border-slate-400 focus:outline-none focus:border-slate-600 cursor-pointer shadow-2xs transition-all"
              title="Filter by status"
            >
              <option value="All">All Verifications ({totalCount})</option>
              <option value="Under Review">Under Review ({reviewCount})</option>
              <option value="Verified">Verified & Active ({verifiedCount})</option>
              <option value="Blocked">Duty Blocked ({blockedCount})</option>
            </select>
            <Filter className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        }
      />

      {/* ========================================================================= */}
      {/* SIDE-BY-SIDE FACE COMPARISON & AUDIT MODAL                                */}
      {/* ========================================================================= */}
      {isModalOpen && selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl flex flex-col border border-slate-200 overflow-hidden max-h-[92vh]">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-100/80 text-emerald-900 flex items-center justify-center shrink-0">
                  <ScanFace className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Live Duty Face Verification Audit
                  </h3>
                  <p className="text-[11px] text-slate-500 font-mono">
                    {selectedRecord.driverName} • {selectedRecord.driverId}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5">
              {/* AI Confidence Meter Banner */}
              <div
                className={`p-4 rounded-xl border flex items-center justify-between ${selectedRecord.faceMatchScore >= 85
                  ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                  : selectedRecord.faceMatchScore >= 60
                    ? 'bg-amber-50/80 border-amber-200 text-amber-950'
                    : 'bg-rose-50/80 border-rose-200 text-rose-950'
                  }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${selectedRecord.faceMatchScore >= 85
                      ? 'bg-emerald-600 text-white'
                      : selectedRecord.faceMatchScore >= 60
                        ? 'bg-amber-600 text-white'
                        : 'bg-rose-600 text-white'
                      }`}
                  >
                    {selectedRecord.faceMatchScore}%
                  </div>
                  <div>
                    <div className="text-xs font-bold">
                      {selectedRecord.faceMatchScore >= 85
                        ? 'High Confidence Match'
                        : selectedRecord.faceMatchScore >= 60
                          ? 'Moderate Confidence - Review Recommended'
                          : 'Face Mismatch Detected (Possible Proxy Driver)'}
                    </div>
                    <div className="text-[11px] opacity-80 mt-0.5">
                      Liveness Test:{' '}
                      <span className="font-semibold">
                        {selectedRecord.livenessPassed ? 'Passed (Live Human Face)' : 'Failed'}
                      </span>
                    </div>
                  </div>
                </div>

                <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-white/80 border border-current shadow-2xs">
                  {selectedRecord.status}
                </span>
              </div>

              {/* Side-by-Side Images */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Left: Registered KYC Photo */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      KYC Approved Photo
                    </span>
                    <span className="text-[10.5px] text-slate-400 font-normal">Original Profile</span>
                  </div>
                  <div className="relative aspect-4/3 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shadow-2xs">
                    <img
                      src={selectedRecord.kycPhoto}
                      alt="KYC Registered"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                {/* Right: Live Duty Selfie */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span className="flex items-center gap-1.5">
                      <Camera className="w-3.5 h-3.5 text-sky-600" />
                      Live Duty Selfie
                    </span>
                    <span className="text-[10.5px] text-sky-700 font-normal font-mono">
                      {selectedRecord.dutyStartTime}
                    </span>
                  </div>
                  <div className="relative aspect-4/3 rounded-xl overflow-hidden border-2 border-sky-400 bg-slate-100 shadow-2xs">
                    <img
                      src={selectedRecord.liveSelfie}
                      alt="Live Selfie"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>

              {/* Audit Details Grid */}
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/80 space-y-2.5">
                <h4 className="text-xs font-semibold text-slate-800 uppercase tracking-wider">
                  Verification & Device Metadata
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                  <div>
                    <span className="text-slate-500 block text-[11px]">Capture Timestamp</span>
                    <span className="font-semibold text-slate-800">{selectedRecord.timestamp}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">GPS Location</span>
                    <span className="font-semibold text-slate-800 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {selectedRecord.location}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">Device Hardware</span>
                    <span className="font-semibold text-slate-800 flex items-center gap-1">
                      <Smartphone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {selectedRecord.deviceModel}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">Network IP & App Build</span>
                    <span className="font-semibold text-slate-800 font-mono text-[11px]">
                      {selectedRecord.ipAddress} • {selectedRecord.appVersion}
                    </span>
                  </div>
                </div>

                {selectedRecord.adminNotes && (
                  <div className="pt-2 border-t border-slate-200 text-xs">
                    <span className="text-slate-500 block text-[11px]">System / Admin Note</span>
                    <p className="text-amber-800 font-medium mt-0.5">{selectedRecord.adminNotes}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 bg-slate-50/50">
              <button
                onClick={() => handleRequestRetake(selectedRecord.id, selectedRecord.driverName)}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
                <span>Request Selfie Retake</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    handleBlock(selectedRecord.id, selectedRecord.driverName);
                  }}
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors shadow-2xs cursor-pointer"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>Block Duty Access</span>
                </button>
                <button
                  onClick={() => {
                    handleApprove(selectedRecord.id, selectedRecord.driverName);
                  }}
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#023526] hover:bg-[#034834] rounded-lg transition-colors shadow-2xs cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5 text-[#c5a880]" />
                  <span>Approve & Allow Orders</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

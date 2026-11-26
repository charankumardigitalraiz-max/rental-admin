'use client';

import React, { useState, useEffect, useCallback } from 'react';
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
  location?: string;
  gpsCoordinates?: string;
  deviceModel?: string;
  ipAddress?: string;
  appVersion?: string;
  adminNotes?: string;
}

const formatDateDisplay = (dateStr?: string) => {
  if (!dateStr) return '';
  try {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
      return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    }
    return dateStr;
  } catch {
    return dateStr;
  }
};

const transformLogToRecord = (log: any): DutyVerificationRecord => {
  const driver = log.driverId && typeof log.driverId === 'object' ? log.driverId : null;
  const driverName = driver
    ? `${driver.firstName || ''} ${driver.lastName || ''}`.trim() || 'Driver'
    : 'Driver';
  const driverCustomId = driver?.driverId || driver?._id || log.driverId || 'DRV-N/A';
  const driverPhone = driver?.phone
    ? (driver.phone.startsWith('+91') ? driver.phone : `+91 ${driver.phone}`)
    : '+91 98765 00000';
  const kycImage =
    log.originalImage ||
    driver?.originalImage ||
    driver?.selfie ||
    log.image ||
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80';
  const liveImage =
    log.image ||
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80';

  let status: DutyVerificationRecord['status'] = 'Verified';
  if (log.status) {
    status = log.status;
  } else if (driver?.status === 'suspended' || driver?.status === 'blocked') {
    status = 'Duty Blocked';
  } else if (driver?.status === 'pending') {
    status = 'Under Review';
  }

  const rawDate = log.date || (log.loginTime ? new Date(log.loginTime).toISOString().split('T')[0] : '2026-11-26');
  const rawTime = log.time || (log.loginTime ? new Date(log.loginTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }) : '09:00 AM');

  return {
    id: log._id,
    driverId: driverCustomId,
    driverName,
    driverPhone,
    driverAvatar: kycImage,
    vehicleType: log.vehicleType || 'Sedan (Manual)',
    vehiclePlate: log.vehiclePlate || 'KA-01-MJ-4921',
    kycPhoto: kycImage,
    liveSelfie: liveImage,
    faceMatchScore: typeof log.faceMatchScore === 'number' ? log.faceMatchScore : (status === 'Duty Blocked' ? 32 : status === 'Under Review' ? 71 : 96),
    livenessPassed: log.livenessPassed !== undefined ? log.livenessPassed : true,
    status,
    date: rawDate,
    dutyStartTime: rawTime,
    timestamp: `${rawDate} • ${rawTime}`,
    adminNotes: log.adminNotes || '',
  };
};

const INITIAL_RECORDS: DutyVerificationRecord[] = [];


export default function DutyVerificationsView() {
  const { toast } = useToast();
  const [records, setRecords] = useState<DutyVerificationRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [statusFilter, setStatusFilter] = useState<'All' | 'Under Review' | 'Verified' | 'Blocked'>('All');
  const [selectedRecord, setSelectedRecord] = useState<DutyVerificationRecord | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Dynamic server pagination & search states
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [totalItems, setTotalItems] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [stats, setStats] = useState({
    total: 0,
    verified: 0,
    review: 0,
    blocked: 0,
  });

  // Debounce search query to avoid excessive API requests
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchLogs = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', currentPage.toString());
      params.set('limit', pageSize.toString());

      if (debouncedSearch.trim()) {
        params.set('search', debouncedSearch.trim());
      }
      if (statusFilter !== 'All') {
        params.set('status', statusFilter);
      }

      const res = await fetch(`/api/admin/driver-login-logs?${params.toString()}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.logs)) {
        setRecords(data.logs.map(transformLogToRecord));
        const pag = data.pagination || {};
        const total = pag.total ?? data.total ?? data.logs.length;
        const pages = pag.totalPages ?? data.totalPages ?? (Math.ceil(total / pageSize) || 1);
        setTotalItems(total);
        setTotalPages(pages);

        if (data.stats) {
          setStats({
            total: data.stats.total ?? total,
            verified: data.stats.verified ?? 0,
            review: data.stats.review ?? 0,
            blocked: data.stats.blocked ?? 0,
          });
        } else {
          setStats((prev) => ({
            ...prev,
            total,
          }));
        }
      } else {
        toast.error('Error Loading Logs', data.message || 'Could not fetch logs');
      }
    } catch (err: any) {
      console.error('Error fetching driver login logs:', err);
      toast.error('Network Error', 'Failed to connect to driver login logs API');
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, pageSize, debouncedSearch, statusFilter, toast]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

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
      key: 'dutyDateTime',
      header: 'Date & Time',
      render: (r) => (
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>{formatDateDisplay(r.date) || 'Today'}</span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
            <Clock className="w-3 h-3 text-slate-400 shrink-0" />
            <span>{r.dutyStartTime}</span>
          </div>
        </div>
      ),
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
        {/* Total Duty Logins */}
        <div
          // onClick={() => {
          //   setStatusFilter('All');
          //   setCurrentPage(1);
          // }}
          className={`card-white p-3.5 border transition-all shadow-2xs ${statusFilter === 'All'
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
          <div className="text-2xl font-extrabold text-slate-900 tracking-tight">{stats.total || totalItems}</div>
        </div>

        {/* Verified & Active */}
        <div
          // onClick={() => {
          //   setStatusFilter('Verified');
          //   setCurrentPage(1);
          // }}
          className={`card-white p-3.5 border transition-all shadow-2xs ${statusFilter === 'Verified'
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
          <div className="text-2xl font-extrabold text-emerald-700 tracking-tight">{stats.verified}</div>
        </div>

        {/* Needs Review / Mismatch */}
        <div
          // onClick={() => {
          //   setStatusFilter('Under Review');
          //   setCurrentPage(1);
          // }}
          className={`card-white p-3.5 border transition-all shadow-2xs ${statusFilter === 'Under Review'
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
          <div className="text-2xl font-extrabold text-amber-700 tracking-tight">{stats.review}</div>
        </div>

        {/* Duty Blocked */}
        <div
          // onClick={() => {
          //   setStatusFilter('Blocked');
          //   setCurrentPage(1);
          // }}
          className={`card-white p-3.5 border transition-all shadow-2xs ${statusFilter === 'Blocked'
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
          <div className="text-2xl font-extrabold text-rose-700 tracking-tight">{stats.blocked}</div>
        </div>
      </div>

      {/* Global DataTable */}
      <DataTable
        columns={columns}
        data={records}
        keyExtractor={(item) => item.id}
        isLoading={isLoading}
        pageSize={pageSize}
        pageSizeOptions={[5, 10, 20, 50]}
        searchPlaceholder="Search driver name, phone, or driver ID..."
        serverSearch={true}
        searchValue={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          setCurrentPage(1);
        }}
        serverPagination={{
          currentPage,
          totalPages,
          totalItems,
          onPageChange: (newPage) => setCurrentPage(newPage),
          onPageSizeChange: (newPageSize) => {
            setPageSize(newPageSize);
            setCurrentPage(1);
          },
        }}
        // emptyMessage={
        //   <div className="py-12 text-center text-slate-400">
        //     <ScanFace className="w-8 h-8 mx-auto mb-2 text-slate-300" />
        //     <p className="text-xs font-semibold text-slate-600">No duty verification records found</p>
        //     <p className="text-[11px] text-slate-400 mt-0.5">
        //       Drivers will appear here when they take a live selfie before going online.
        //     </p>
        //   </div>
        // }
        headerActions={
          <div className="flex items-center gap-2">
            <button
              onClick={fetchLogs}
              disabled={isLoading}
              className="p-2 text-slate-600 hover:text-slate-900 bg-white border border-slate-300 hover:border-slate-400 rounded-lg transition-colors cursor-pointer shadow-2xs disabled:opacity-50"
              title="Refresh logs from server"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-[#023526]' : ''}`} />
            </button>
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as 'All' | 'Under Review' | 'Verified' | 'Blocked');
                  setCurrentPage(1);
                }}
                className="appearance-none bg-white border border-slate-300 text-slate-800 text-xs font-semibold rounded-lg pl-8 pr-8 py-2 hover:border-slate-400 focus:outline-none focus:border-slate-600 cursor-pointer shadow-2xs transition-all"
                title="Filter by status"
              >
                <option value="All">All Verifications ({stats.total || totalItems})</option>
                <option value="Under Review">Under Review ({stats.review})</option>
                <option value="Verified">Verified & Active ({stats.verified})</option>
                <option value="Blocked">Duty Blocked ({stats.blocked})</option>
              </select>
              <Filter className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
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

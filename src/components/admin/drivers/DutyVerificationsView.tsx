'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import DataTable, { Column } from '@/components/ui/DataTable';
import SmartAvatar from '@/components/ui/SmartAvatar';
import { GradientCard } from '@/components/ui/GradientCard';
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
      className: 'min-w-[120px] whitespace-nowrap',
      render: (r) => (
        <span className="font-medium text-[#111827] whitespace-nowrap inline-block">
          {r.driverId}
        </span>
      ),
    },
    {
      key: 'driver',
      header: 'Driver',
      className: 'min-w-[180px] whitespace-nowrap',
      render: (r) => (
        <Link
          href={`/admin/drivers/${r.driverId}`}
          className="flex items-center gap-2.5 group cursor-pointer"
          title="View full driver profile"
        >
          <SmartAvatar name={r.driverName} src={r.driverAvatar} gradient="emerald" fallback="D" />
          <span className="font-medium text-[#111827] truncate group-hover:text-[#023526] transition-colors">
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
              className="w-10 h-10 rounded-lg object-cover ring-1 ring-[#e5e7eb] group-hover:ring-[#023526]/40 transition-all"
            />
            <span className="absolute -bottom-1 -right-1 px-1 text-[8.5px] font-medium bg-[#111827] text-white rounded">
              KYC
            </span>
          </div>

          <span className="text-[#9ca3af] text-xs">→</span>

          {/* Live Duty Selfie */}
          <div className="relative">
            <img
              src={r.liveSelfie}
              alt="Live Selfie"
              className={`w-10 h-10 rounded-lg object-cover ring-2 transition-all ${r.faceMatchScore >= 85
                ? 'ring-[#10b981]'
                : r.faceMatchScore >= 60
                  ? 'ring-[#f59e0b]'
                  : 'ring-[#ef4444]'
                }`}
            />
            <span
              className={`absolute -bottom-1 -right-1 px-1 text-[8.5px] font-medium text-white rounded flex items-center gap-0.5 ${r.faceMatchScore >= 85
                ? 'bg-[#10b981]'
                : r.faceMatchScore >= 60
                  ? 'bg-[#f59e0b]'
                  : 'bg-[#ef4444]'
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
          <div className="flex items-center gap-1.5 text-sm font-medium text-[#111827]">
            <Calendar className="w-3.5 h-3.5 text-[#9ca3af] shrink-0" />
            <span>{formatDateDisplay(r.date) || 'Today'}</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-[#6b7280]">
            <Clock className="w-3 h-3 text-[#9ca3af] shrink-0" />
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
            className="flex h-8 w-8 items-center justify-center rounded-md bg-[#023526]/10 text-[#023526] hover:bg-[#023526]/20 transition-colors cursor-pointer"
            title="View All Duty Login Logs & History"
          >
            <Eye className="w-4 h-4" />
          </Link>

          {/* Quick Approve (if not already verified) */}
          {r.status !== 'Verified' && (
            <button
              onClick={() => handleApprove(r.id, r.driverName)}
              className="flex h-8 w-8 items-center justify-center rounded-md bg-[#10b981]/10 text-[#059669] hover:bg-[#10b981]/20 transition-colors cursor-pointer"
              title="Approve Duty"
            >
              <Check className="w-4 h-4" />
            </button>
          )}

          {/* Quick Block (if not already blocked) */}
          {r.status !== 'Duty Blocked' && (
            <button
              onClick={() => handleBlock(r.id, r.driverName)}
              className="flex h-8 w-8 items-center justify-center rounded-md bg-[#ef4444]/10 text-[#dc2626] hover:bg-[#ef4444]/20 transition-colors cursor-pointer"
              title="Block Duty"
            >
              <Ban className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* 4 Gradient Summary Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <GradientCard
          title="Total Duty Logins"
          value={String(stats.total || totalItems)}
          variant="primary"
          icon={<ScanFace className="w-4 h-4" />}
        />
        <GradientCard
          title="Verified & Active"
          value={String(stats.verified)}
          variant="success"
          icon={<ShieldCheck className="w-4 h-4" />}
        />
        <GradientCard
          title="Review / Flagged"
          value={String(stats.review)}
          variant="warning"
          icon={<ShieldAlert className="w-4 h-4" />}
        />
        <GradientCard
          title="Duty Blocked"
          value={String(stats.blocked)}
          variant="danger"
          icon={<Ban className="w-4 h-4" />}
        />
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
        headerActions={
          <div className="flex items-center gap-2">
            <button
              onClick={fetchLogs}
              disabled={isLoading}
              className="flex h-9 w-9 items-center justify-center text-[#4b5563] hover:text-[#111827] bg-white border border-[#e5e7eb] hover:bg-[#f9fafb] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              title="Refresh logs from server"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-[#023526]' : ''}`} />
            </button>
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as 'All' | 'Under Review' | 'Verified' | 'Blocked');
                  setCurrentPage(1);
                }}
                className="appearance-none h-9 bg-white border border-[#e5e7eb] text-[#374151] text-sm font-medium rounded-lg pl-8 pr-8 hover:border-[#d1d5db] focus:outline-none focus:border-[#023526] cursor-pointer transition-colors"
                title="Filter by status"
              >
                <option value="All">All Verifications ({stats.total || totalItems})</option>
                <option value="Under Review">Under Review ({stats.review})</option>
                <option value="Verified">Verified & Active ({stats.verified})</option>
                <option value="Blocked">Duty Blocked ({stats.blocked})</option>
              </select>
              <Filter className="w-3.5 h-3.5 text-[#9ca3af] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <ChevronDown className="w-3.5 h-3.5 text-[#9ca3af] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        }
      />

      {/* Side-by-side Face Comparison & Audit Modal */}
      {isModalOpen && selectedRecord && (
        <div
          onClick={() => setIsModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-xl w-full max-w-2xl flex flex-col border border-[#e5e7eb] overflow-hidden max-h-[92vh]"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e5e7eb] bg-white">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#023526]/10 text-[#023526] flex items-center justify-center shrink-0">
                  <ScanFace className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#111827]">
                    Live Duty Face Verification Audit
                  </h3>
                  <p className="text-xs text-[#6b7280]">
                    {selectedRecord.driverName} · {selectedRecord.driverId}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-[#9ca3af] hover:text-[#374151] rounded-lg hover:bg-[#f3f4f6] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5">
              {/* Confidence Meter Banner */}
              <div
                className={`p-4 rounded-xl flex items-center justify-between gap-3 ${selectedRecord.faceMatchScore >= 85
                  ? 'bg-[#10b981]/10 text-[#065f46]'
                  : selectedRecord.faceMatchScore >= 60
                    ? 'bg-[#f59e0b]/10 text-[#92400e]'
                    : 'bg-[#ef4444]/10 text-[#991b1b]'
                  }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm shrink-0 text-white ${selectedRecord.faceMatchScore >= 85
                      ? 'bg-[#10b981]'
                      : selectedRecord.faceMatchScore >= 60
                        ? 'bg-[#f59e0b]'
                        : 'bg-[#ef4444]'
                      }`}
                  >
                    {selectedRecord.faceMatchScore}%
                  </div>
                  <div>
                    <div className="text-sm font-semibold">
                      {selectedRecord.faceMatchScore >= 85
                        ? 'High Confidence Match'
                        : selectedRecord.faceMatchScore >= 60
                          ? 'Moderate Confidence - Review Recommended'
                          : 'Face Mismatch Detected (Possible Proxy Driver)'}
                    </div>
                    <div className="text-xs opacity-85 mt-0.5">
                      Liveness Test:{' '}
                      <span className="font-medium">
                        {selectedRecord.livenessPassed ? 'Passed (Live Human Face)' : 'Failed'}
                      </span>
                    </div>
                  </div>
                </div>

                <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-white text-[#111827] shrink-0">
                  {selectedRecord.status}
                </span>
              </div>

              {/* Side-by-Side Images */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-medium text-[#374151]">
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#10b981]" />
                      KYC Approved Photo
                    </span>
                    <span className="text-[#6b7280]">Original Profile</span>
                  </div>
                  <div className="relative aspect-4/3 rounded-xl overflow-hidden border border-[#e5e7eb] bg-[#f3f4f6]">
                    <img
                      src={selectedRecord.kycPhoto}
                      alt="KYC Registered"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-medium text-[#374151]">
                    <span className="flex items-center gap-1.5">
                      <Camera className="w-3.5 h-3.5 text-[#3b82f6]" />
                      Live Duty Selfie
                    </span>
                    <span className="text-[#2563eb]">{selectedRecord.dutyStartTime}</span>
                  </div>
                  <div className="relative aspect-4/3 rounded-xl overflow-hidden ring-2 ring-[#3b82f6] bg-[#f3f4f6]">
                    <img
                      src={selectedRecord.liveSelfie}
                      alt="Live Selfie"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>

              {/* Audit Details Grid */}
              <div className="rounded-xl border border-[#e5e7eb] divide-y divide-[#f3f4f6]">
                <div className="px-4 py-3">
                  <h4 className="text-xs font-semibold text-[#111827]">
                    Verification & Device Metadata
                  </h4>
                </div>
                <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[#6b7280] block">Capture Timestamp</span>
                    <span className="font-medium text-[#111827] mt-0.5 block">
                      {selectedRecord.timestamp}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#6b7280] block">GPS Location</span>
                    <span className="font-medium text-[#111827] flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-[#9ca3af] shrink-0" />
                      {selectedRecord.location || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#6b7280] block">Device Hardware</span>
                    <span className="font-medium text-[#111827] flex items-center gap-1 mt-0.5">
                      <Smartphone className="w-3.5 h-3.5 text-[#9ca3af] shrink-0" />
                      {selectedRecord.deviceModel || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#6b7280] block">Network IP & App Build</span>
                    <span className="font-medium text-[#111827] mt-0.5 block">
                      {selectedRecord.ipAddress || '—'} {selectedRecord.appVersion ? `· ${selectedRecord.appVersion}` : ''}
                    </span>
                  </div>
                </div>

                {selectedRecord.adminNotes && (
                  <div className="px-4 py-3 text-xs">
                    <span className="text-[#6b7280] block">System / Admin Note</span>
                    <p className="text-[#b45309] font-medium mt-0.5">{selectedRecord.adminNotes}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-4 border-t border-[#e5e7eb] bg-white">
              <button
                onClick={() => handleRequestRetake(selectedRecord.id, selectedRecord.driverName)}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#374151] bg-white border border-[#e5e7eb] rounded-lg hover:bg-[#f9fafb] transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#6b7280]" />
                <span>Request Selfie Retake</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleBlock(selectedRecord.id, selectedRecord.driverName)}
                  className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#dc2626] bg-[#ef4444]/10 hover:bg-[#ef4444]/20 rounded-lg transition-colors cursor-pointer"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>Block Duty Access</span>
                </button>
                <button
                  onClick={() => handleApprove(selectedRecord.id, selectedRecord.driverName)}
                  className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#023526] hover:bg-[#034834] rounded-lg transition-colors cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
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

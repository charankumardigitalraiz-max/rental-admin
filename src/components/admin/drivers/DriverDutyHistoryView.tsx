'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import DataTable, { Column } from '@/components/ui/DataTable';
import { useToast } from '@/context/ToastContext';
import {
  ArrowLeft,
  ScanFace,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Eye,
  Camera,
  ShieldCheck,
  Ban,
  Check,
  RefreshCw,
  X,
  Calendar,
  Car,
  Phone,
  Filter,
  ChevronDown,
} from 'lucide-react';

export interface DutyLoginSession {
  sessionId: string;
  logId?: string;
  date: string;
  loginTime: string;
  logoutTime?: string;
  shiftDuration?: string;
  tripsCompleted?: number;
  kycPhoto: string;
  liveSelfie: string;
  faceMatchScore: number;
  livenessPassed: boolean;
  status: 'Verified' | 'Under Review' | 'Mismatch Flagged' | 'Duty Blocked';
  notes?: string;
}

interface DriverDutyHistoryViewProps {
  driverId: string;
}

export interface DriverProfile {
  id?: string;
  driverId: string;
  name: string;
  phone: string;
  email?: string;
  avatar: string;
  kycPhoto: string;
  vehicleType: string;
  vehiclePlate: string;
  joinDate: string;
  rating: number;
  status?: string;
  isOnline?: boolean;
  totalShifts: number;
  avgMatchScore?: number;
  verifiedCount?: number;
  flaggedCount?: number;
}

export default function DriverDutyHistoryView({ driverId }: DriverDutyHistoryViewProps) {
  const { toast } = useToast();

  const [profile, setProfile] = useState<DriverProfile>({
    driverId,
    name: 'Loading driver...',
    phone: '—',
    email: '',
    avatar: '',
    kycPhoto: '',
    vehicleType: '—',
    vehiclePlate: '—',
    joinDate: '—',
    rating: 0,
    totalShifts: 0,
    avgMatchScore: 0,
    verifiedCount: 0,
    flaggedCount: 0,
  });

  const [sessions, setSessions] = useState<DutyLoginSession[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Pagination & filter state
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [totalItems, setTotalItems] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [statusFilter, setStatusFilter] = useState<'All' | 'Verified' | 'Flagged'>('All');
  const [selectedSession, setSelectedSession] = useState<DutyLoginSession | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch driver verification history from dedicated API
  const fetchDriverHistory = useCallback(async () => {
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

      const res = await fetch(
        `/api/admin/driver-verification-history/${encodeURIComponent(driverId)}?${params.toString()}`
      );
      const data = await res.json();
      if (data.success) {
        if (data.driver) {
          setProfile(data.driver);
        }
        if (Array.isArray(data.sessions)) {
          setSessions(data.sessions);
        }
        if (data.pagination) {
          setTotalItems(data.pagination.total ?? data.sessions?.length ?? 0);
          setTotalPages(data.pagination.totalPages ?? 1);
        }
      } else {
        console.warn('Driver verification history fetch notice:', data.message);
      }
    } catch (err: any) {
      console.error('Error fetching driver verification history:', err);
      toast.error('Network Error', 'Failed to connect to driver verification history API');
    } finally {
      setIsLoading(false);
    }
  }, [driverId, currentPage, pageSize, debouncedSearch, statusFilter, toast]);

  useEffect(() => {
    fetchDriverHistory();
  }, [fetchDriverHistory]);

  // Metrics
  const totalSessions = profile?.totalShifts || totalItems;
  const verifiedCount = profile?.verifiedCount ?? sessions.filter((s) => s.status === 'Verified').length;
  const flaggedCount = profile?.flaggedCount ?? sessions.filter((s) => s.status !== 'Verified').length;
  const avgMatchScore = profile?.avgMatchScore ?? 96;

  const handleApproveSession = async (sessionId: string, logId?: string) => {
    setSessions((prev) =>
      prev.map((s) => (s.sessionId === sessionId ? { ...s, status: 'Verified' } : s))
    );
    toast.success('Duty Approved', `Session ${sessionId} has been verified.`);
    if (selectedSession?.sessionId === sessionId) {
      setSelectedSession((prev) => (prev ? { ...prev, status: 'Verified' } : null));
    }

    if (logId) {
      try {
        await fetch(`/api/admin/driver-verification-history/${encodeURIComponent(driverId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ logId, status: 'Verified' }),
        });
      } catch (err) {
        console.error('Error updating session status:', err);
      }
    }
  };

  const handleBlockSession = async (sessionId: string, logId?: string) => {
    setSessions((prev) =>
      prev.map((s) => (s.sessionId === sessionId ? { ...s, status: 'Duty Blocked' } : s))
    );
    toast.error('Duty Blocked', `Session ${sessionId} has been blocked.`);
    if (selectedSession?.sessionId === sessionId) {
      setSelectedSession((prev) => (prev ? { ...prev, status: 'Duty Blocked' } : null));
    }

    if (logId) {
      try {
        await fetch(`/api/admin/driver-verification-history/${encodeURIComponent(driverId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ logId, status: 'Duty Blocked' }),
        });
      } catch (err) {
        console.error('Error updating session status:', err);
      }
    }
  };

  // Define Table Columns
  const columns: Column<DutyLoginSession>[] = [
    {
      key: 'date',
      header: 'Session Date & Time',
      className: 'min-w-[170px] whitespace-nowrap',
      render: (s) => (
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 font-semibold text-slate-900 text-xs">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>{s.date}</span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
            <Clock className="w-3 h-3 text-slate-400 shrink-0" />
            <span>Login: {s.loginTime}</span>
            {s.logoutTime && <span>• Logout: {s.logoutTime}</span>}
          </div>
        </div>
      ),
    },
    {
      key: 'selfieCheck',
      header: 'Face Check',
      className: 'min-w-[150px] whitespace-nowrap',
      render: (s) => (
        <div
          onClick={() => {
            setSelectedSession(s);
            setIsModalOpen(true);
          }}
          className="flex items-center gap-2 cursor-pointer group"
          title="Click to zoom side-by-side comparison"
        >
          {/* KYC Photo */}
          <div className="relative">
            <img
              src={s.kycPhoto}
              alt="ORIGINAL"
              className="w-10 h-10 rounded-lg object-cover border border-slate-300 group-hover:border-slate-500 transition-colors"
            />
            <span className="absolute -bottom-1 -right-1 px-1 py-0.2 text-[8.5px] font-semibold bg-slate-800 text-white rounded">
              ORIGINAL
            </span>
          </div>

          <span className="text-slate-400 font-bold text-xs">➔</span>

          {/* Live Duty Selfie */}
          <div className="relative">
            <img
              src={s.liveSelfie}
              alt="Live Selfie"
              className={`w-10 h-10 rounded-lg object-cover border-2 transition-all ${s.faceMatchScore >= 85
                ? 'border-emerald-500 ring-2 ring-emerald-100'
                : s.faceMatchScore >= 60
                  ? 'border-amber-500 ring-2 ring-amber-100'
                  : 'border-rose-500 ring-2 ring-rose-100'
                }`}
            />
            <span
              className={`absolute -bottom-1 -right-1 px-1 py-0.2 text-[8.5px] font-semibold text-white rounded flex items-center gap-0.5 ${s.faceMatchScore >= 85
                ? 'bg-emerald-600'
                : s.faceMatchScore >= 60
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
      key: 'status',
      header: 'Status',
      className: 'min-w-[130px] whitespace-nowrap',
      render: (s) => {
        let badgeStyle = 'bg-emerald-50 text-emerald-800 border-emerald-200';
        if (s.status === 'Under Review') {
          badgeStyle = 'bg-amber-50 text-amber-800 border-amber-200';
        } else if (s.status === 'Mismatch Flagged') {
          badgeStyle = 'bg-rose-50 text-rose-800 border-rose-200';
        } else if (s.status === 'Duty Blocked') {
          badgeStyle = 'bg-slate-100 text-slate-700 border-slate-300';
        }

        return (
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold border ${badgeStyle}`}
          >
            {s.status}
          </span>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (s) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            onClick={() => {
              setSelectedSession(s);
              setIsModalOpen(true);
            }}
            className="p-1.5 text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200/80 rounded-md transition-all shadow-2xs cursor-pointer"
            title="Inspect Login Photos & Metadata"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-3">
      {/* Back Button & Top Navigation */}
      <div className="flex items-center justify-between">
        <Link
          href="/admin/drivers/duty-verifications"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-2xs transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </Link>

        <span className="text-xs font-mono text-slate-500">
          Driver ID: <strong className="text-slate-800">{profile.driverId}</strong>
        </span>
      </div>

      {/* Driver Profile Header Banner */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-2xs">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          {/* Driver Left Info */}
          <div className="flex items-center gap-4">
            <Link
              href={`/admin/drivers/${profile.driverId}`}
              className="relative block group cursor-pointer shrink-0"
              title="View full driver profile"
            >
              {profile.kycPhoto ? (
                <img
                  src={profile.kycPhoto}
                  alt={profile.name}
                  className="w-16 h-16 rounded-xl object-cover border-2 border-emerald-500 shadow-xs group-hover:scale-105 group-hover:ring-2 group-hover:ring-[#023526]/20 transition-all"
                />
              ) : (
                <div className="w-16 h-16 rounded-xl bg-slate-100 flex items-center justify-center border-2 border-slate-300">
                  <ScanFace className="w-8 h-8 text-slate-400" />
                </div>
              )}
            </Link>

            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Link
                  href={`/admin/drivers/${profile.driverId}`}
                  className="text-base font-bold text-slate-900 hover:text-[#023526] hover:underline underline-offset-2 transition-colors cursor-pointer"
                  title="View full driver profile"
                >
                  {profile.name}
                </Link>
                <span className="px-2 py-0.2 text-[10px] font-semibold bg-emerald-100 text-emerald-800 rounded-full border border-emerald-200">
                  Rating ★ {profile.rating}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                <span className="flex items-center gap-1">
                  <Phone className="w-3 h-3 text-slate-400" />
                  {profile.phone}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Car className="w-3 h-3 text-slate-400" />
                  {profile.vehicleType} ({profile.vehiclePlate})
                </span>
                <span>•</span>
                <span className="text-slate-400">Joined: {profile.joinDate}</span>
              </div>
            </div>
          </div>

          {/* Quick Metrics Cards */}
          <div className="grid grid-cols-2 gap-3 w-full sm:w-auto">
            <div className="bg-emerald-50 p-3 rounded-lg border border-emerald-200/80 text-center min-w-[100px]">
              <span className="text-[10.5px] font-semibold text-emerald-700 block uppercase">
                Avg Match
              </span>
              <span className="text-sm font-bold text-emerald-900">{avgMatchScore}%</span>
            </div>

            <div className="bg-amber-50 p-3 rounded-lg border border-amber-200/80 text-center min-w-[100px]">
              <span className="text-[10.5px] font-semibold text-amber-700 block uppercase">
                Flagged
              </span>
              <span className="text-sm font-bold text-amber-900">{flaggedCount}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Complete Historical Sessions DataTable */}
      <DataTable
        columns={columns}
        data={sessions}
        keyExtractor={(item) => item.sessionId}
        isLoading={isLoading}
        pageSize={pageSize}
        pageSizeOptions={[5, 10, 20]}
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
        searchPlaceholder="Search login sessions by date or status..."
        emptyMessage={
          <div className="py-12 text-center text-slate-400">
            <Clock className="w-8 h-8 mx-auto mb-2 text-slate-300" />
            <p className="text-xs font-semibold text-slate-600">No login sessions found</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Every time {profile.name} starts duty, their login selfie and verification record will log here.
            </p>
          </div>
        }
        headerActions={
          <div className="flex items-center gap-2">
            <button
              onClick={fetchDriverHistory}
              disabled={isLoading}
              className="p-2 text-slate-600 hover:text-slate-900 bg-white border border-slate-300 hover:border-slate-400 rounded-lg transition-colors cursor-pointer shadow-2xs disabled:opacity-50"
              title="Refresh sessions from server"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-[#023526]' : ''}`} />
            </button>

          </div>
        }
      />

      {/* ========================================================================= */}
      {/* ZOOM / AUDIT COMPARISON MODAL FOR SELECTED SESSION                        */}
      {/* ========================================================================= */}
      {isModalOpen && selectedSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl flex flex-col border border-slate-200 overflow-hidden max-h-[92vh]">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-100/80 text-emerald-900 flex items-center justify-center shrink-0">
                  <ScanFace className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-md font-bold text-slate-900">
                    Session Facial Verification Audit
                  </h3>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {profile.name} • {selectedSession.date} at {selectedSession.loginTime}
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
              {/* Side-by-Side Images */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Registered KYC Photo */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      Original Photo
                    </span>
                  </div>
                  <div className="relative aspect-4/3 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shadow-2xs">
                    <img
                      src={selectedSession.kycPhoto}
                      alt="KYC Registered"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                {/* Live Duty Selfie */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span className="flex items-center gap-1.5">
                      <Camera className="w-3.5 h-3.5 text-sky-600" />
                      Live Duty Selfie
                    </span>
                    <span className="text-[10.5px] text-sky-700 font-normal font-mono">
                      {selectedSession.loginTime}
                    </span>
                  </div>
                  <div className="relative aspect-4/3 rounded-xl overflow-hidden border-2 border-sky-400 bg-slate-100 shadow-2xs">
                    <img
                      src={selectedSession.liveSelfie}
                      alt="Live Selfie"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>

              {/* Audit Details */}
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/80 space-y-3">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Session Details
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-0.5">
                  <div className="bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-2xs flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-200/70">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div className="space-y-0.5 min-w-0">
                      <span className="text-xs font-semibold text-slate-600 block">
                        Login Date
                      </span>
                      <span className="text-sm font-bold text-slate-900 block truncate">
                        {selectedSession.date}
                      </span>
                    </div>
                  </div>

                  <div className="bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-2xs flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center shrink-0 border border-sky-200/70">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div className="space-y-0.5 min-w-0">
                      <span className="text-xs font-semibold text-slate-600 block">
                        Login Time
                      </span>
                      <span className="text-sm font-bold text-slate-900 font-mono block truncate">
                        {selectedSession.loginTime}
                      </span>
                    </div>
                  </div>
                </div>

                {selectedSession.notes && (
                  <div className="pt-2 border-t border-slate-200">
                    <span className="text-xs font-semibold text-slate-600 block mb-1">
                      Audit Note
                    </span>
                    <p className="text-xs text-amber-900 font-medium bg-amber-50/80 p-2.5 rounded-lg border border-amber-200/80">
                      {selectedSession.notes}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 bg-slate-50/50">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer"
              >
                Close
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleApproveSession(selectedSession.sessionId, selectedSession.logId)}
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#023526] hover:bg-[#034834] rounded-lg transition-colors shadow-2xs cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5 text-[#c5a880]" />
                  <span>Approve Session</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

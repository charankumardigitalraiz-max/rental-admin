'use client';

import React, { useState } from 'react';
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
  MapPin,
  Smartphone,
  Eye,
  Camera,
  ShieldCheck,
  ShieldAlert,
  Ban,
  Check,
  RefreshCw,
  X,
  Calendar,
  Car,
  Phone,
  Sparkles,
  Filter,
  ChevronDown,
} from 'lucide-react';

export interface DutyLoginSession {
  sessionId: string;
  date: string;
  loginTime: string;
  logoutTime?: string;
  shiftDuration: string;
  tripsCompleted: number;
  kycPhoto: string;
  liveSelfie: string;
  faceMatchScore: number;
  livenessPassed: boolean;
  status: 'Verified' | 'Under Review' | 'Mismatch Flagged' | 'Duty Blocked';
  location: string;
  gpsCoordinates: string;
  deviceModel: string;
  ipAddress: string;
  appVersion: string;
  notes?: string;
}

interface DriverDutyHistoryViewProps {
  driverId: string;
}

// Mock database of historical login sessions per driver
const MOCK_DRIVER_PROFILES: Record<
  string,
  {
    name: string;
    phone: string;
    driverId: string;
    avatar: string;
    kycPhoto: string;
    vehicleType: string;
    vehiclePlate: string;
    joinDate: string;
    rating: number;
    totalShifts: number;
    sessions: DutyLoginSession[];
  }
> = {
  'DRV-8492': {
    name: 'Vikram Singh',
    phone: '+91 91234 56789',
    driverId: 'DRV-8492',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    kycPhoto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80',
    vehicleType: 'Sedan (Manual)',
    vehiclePlate: 'KA-01-MJ-4921',
    joinDate: 'March 14, 2025',
    rating: 4.9,
    totalShifts: 62,
    sessions: [
      {
        sessionId: 'SESS-2026-901',
        date: 'Today (Nov 21, 2026)',
        loginTime: '08:15 AM',
        shiftDuration: 'Active Shift (Ongoing)',
        tripsCompleted: 4,
        kycPhoto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80',
        liveSelfie: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=600&q=80',
        faceMatchScore: 97,
        livenessPassed: true,
        status: 'Verified',
        location: 'Indiranagar 100ft Road, Bangalore',
        gpsCoordinates: '12.9716° N, 77.6412° E',
        deviceModel: 'Samsung Galaxy S23 (Android 14)',
        ipAddress: '157.49.12.84',
        appVersion: 'v2.4.1 (Build 192)',
      },
      {
        sessionId: 'SESS-2026-894',
        date: 'Nov 20, 2026',
        loginTime: '08:10 AM',
        logoutTime: '06:45 PM',
        shiftDuration: '10 hrs 35 mins',
        tripsCompleted: 8,
        kycPhoto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80',
        liveSelfie: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=600&q=80',
        faceMatchScore: 96,
        livenessPassed: true,
        status: 'Verified',
        location: 'Indiranagar Metro Station, Bangalore',
        gpsCoordinates: '12.9784° N, 77.6408° E',
        deviceModel: 'Samsung Galaxy S23 (Android 14)',
        ipAddress: '157.49.12.84',
        appVersion: 'v2.4.1 (Build 192)',
      },
      {
        sessionId: 'SESS-2026-881',
        date: 'Nov 19, 2026',
        loginTime: '07:55 AM',
        logoutTime: '05:30 PM',
        shiftDuration: '9 hrs 35 mins',
        tripsCompleted: 7,
        kycPhoto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80',
        liveSelfie: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=600&q=80',
        faceMatchScore: 95,
        livenessPassed: true,
        status: 'Verified',
        location: 'Domlur Flyover Junction, Bangalore',
        gpsCoordinates: '12.9609° N, 77.6387° E',
        deviceModel: 'Samsung Galaxy S23 (Android 14)',
        ipAddress: '157.49.12.84',
        appVersion: 'v2.4.1 (Build 192)',
      },
      {
        sessionId: 'SESS-2026-872',
        date: 'Nov 18, 2026',
        loginTime: '08:30 AM',
        logoutTime: '07:15 PM',
        shiftDuration: '10 hrs 45 mins',
        tripsCompleted: 9,
        kycPhoto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80',
        liveSelfie: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=600&q=80',
        faceMatchScore: 98,
        livenessPassed: true,
        status: 'Verified',
        location: 'Old Airport Road, Bangalore',
        gpsCoordinates: '12.9592° N, 77.6568° E',
        deviceModel: 'Samsung Galaxy S23 (Android 14)',
        ipAddress: '157.49.12.84',
        appVersion: 'v2.4.1 (Build 192)',
      },
      {
        sessionId: 'SESS-2026-860',
        date: 'Nov 17, 2026',
        loginTime: '08:05 AM',
        logoutTime: '06:00 PM',
        shiftDuration: '9 hrs 55 mins',
        tripsCompleted: 6,
        kycPhoto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80',
        liveSelfie: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80',
        faceMatchScore: 99,
        livenessPassed: true,
        status: 'Verified',
        location: 'Koramangala 80ft Road, Bangalore',
        gpsCoordinates: '12.9348° N, 77.6200° E',
        deviceModel: 'Samsung Galaxy S23 (Android 14)',
        ipAddress: '157.49.12.84',
        appVersion: 'v2.4.1 (Build 192)',
      },
      {
        sessionId: 'SESS-2026-848',
        date: 'Nov 16, 2026',
        loginTime: '09:20 AM',
        logoutTime: '07:30 PM',
        shiftDuration: '10 hrs 10 mins',
        tripsCompleted: 8,
        kycPhoto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80',
        liveSelfie: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=600&q=80',
        faceMatchScore: 94,
        livenessPassed: true,
        status: 'Verified',
        location: 'Indiranagar 100ft Road, Bangalore',
        gpsCoordinates: '12.9716° N, 77.6412° E',
        deviceModel: 'Samsung Galaxy S23 (Android 14)',
        ipAddress: '157.49.12.84',
        appVersion: 'v2.4.0 (Build 188)',
      },
    ],
  },
  'DRV-7319': {
    name: 'Rajesh Kumar Verma',
    phone: '+91 98765 12345',
    driverId: 'DRV-7319',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=200&q=80',
    kycPhoto: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=600&q=80',
    vehicleType: 'SUV (Automatic)',
    vehiclePlate: 'KA-04-NB-1182',
    joinDate: 'January 10, 2025',
    rating: 4.7,
    totalShifts: 44,
    sessions: [
      {
        sessionId: 'SESS-2026-902',
        date: 'Today (Nov 21, 2026)',
        loginTime: '08:30 AM',
        shiftDuration: 'Under Review',
        tripsCompleted: 0,
        kycPhoto: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=600&q=80',
        liveSelfie: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=600&q=80',
        faceMatchScore: 71,
        livenessPassed: true,
        status: 'Under Review',
        location: 'Koramangala 5th Block, Bangalore',
        gpsCoordinates: '12.9352° N, 77.6245° E',
        deviceModel: 'OnePlus 11R (Android 14)',
        ipAddress: '49.37.188.23',
        appVersion: 'v2.4.1 (Build 192)',
        notes: 'Lighting was dim; manual check requested by system.',
      },
      {
        sessionId: 'SESS-2026-895',
        date: 'Nov 20, 2026',
        loginTime: '08:00 AM',
        logoutTime: '06:15 PM',
        shiftDuration: '10 hrs 15 mins',
        tripsCompleted: 7,
        kycPhoto: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=600&q=80',
        liveSelfie: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=600&q=80',
        faceMatchScore: 95,
        livenessPassed: true,
        status: 'Verified',
        location: 'Koramangala 1st Block, Bangalore',
        gpsCoordinates: '12.9280° N, 77.6320° E',
        deviceModel: 'OnePlus 11R (Android 14)',
        ipAddress: '49.37.188.23',
        appVersion: 'v2.4.1 (Build 192)',
      },
      {
        sessionId: 'SESS-2026-880',
        date: 'Nov 19, 2026',
        loginTime: '08:15 AM',
        logoutTime: '05:45 PM',
        shiftDuration: '9 hrs 30 mins',
        tripsCompleted: 6,
        kycPhoto: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=600&q=80',
        liveSelfie: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=600&q=80',
        faceMatchScore: 96,
        livenessPassed: true,
        status: 'Verified',
        location: 'BTM Layout 2nd Stage, Bangalore',
        gpsCoordinates: '12.9140° N, 77.6100° E',
        deviceModel: 'OnePlus 11R (Android 14)',
        ipAddress: '49.37.188.23',
        appVersion: 'v2.4.1 (Build 192)',
      },
    ],
  },
  'DRV-9104': {
    name: 'Mohammed Zeeshan',
    phone: '+91 97412 88301',
    driverId: 'DRV-9104',
    avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=200&q=80',
    kycPhoto: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=600&q=80',
    vehicleType: 'Luxury (BMW/Audi)',
    vehiclePlate: 'KA-05-MK-9901',
    joinDate: 'June 22, 2025',
    rating: 4.8,
    totalShifts: 38,
    sessions: [
      {
        sessionId: 'SESS-2026-903',
        date: 'Today (Nov 21, 2026)',
        loginTime: '08:42 AM',
        shiftDuration: 'Duty Held',
        tripsCompleted: 0,
        kycPhoto: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=600&q=80',
        liveSelfie: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80',
        faceMatchScore: 28,
        livenessPassed: true,
        status: 'Mismatch Flagged',
        location: 'HSR Layout Sector 2, Bangalore',
        gpsCoordinates: '12.9121° N, 77.6446° E',
        deviceModel: 'Vivo V29 Pro (Android 13)',
        ipAddress: '106.51.72.19',
        appVersion: 'v2.4.0 (Build 188)',
        notes: 'Severe facial mismatch. Potential proxy driver detected.',
      },
      {
        sessionId: 'SESS-2026-896',
        date: 'Nov 20, 2026',
        loginTime: '08:15 AM',
        logoutTime: '06:30 PM',
        shiftDuration: '10 hrs 15 mins',
        tripsCompleted: 5,
        kycPhoto: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=600&q=80',
        liveSelfie: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=600&q=80',
        faceMatchScore: 97,
        livenessPassed: true,
        status: 'Verified',
        location: 'HSR Layout Sector 1, Bangalore',
        gpsCoordinates: '12.9150° N, 77.6480° E',
        deviceModel: 'Vivo V29 Pro (Android 13)',
        ipAddress: '106.51.72.19',
        appVersion: 'v2.4.0 (Build 188)',
      },
    ],
  },
};

export default function DriverDutyHistoryView({ driverId }: DriverDutyHistoryViewProps) {
  const { toast } = useToast();

  // Find or fallback to generic driver profile
  const profile =
    MOCK_DRIVER_PROFILES[driverId] ||
    MOCK_DRIVER_PROFILES['DRV-8492'] || {
      name: 'Driver Profile',
      phone: '+91 91234 56789',
      driverId: driverId,
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
      kycPhoto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80',
      vehicleType: 'Sedan',
      vehiclePlate: 'KA-01-MJ-4921',
      joinDate: 'March 2025',
      rating: 4.8,
      totalShifts: 50,
      sessions: [],
    };

  const [sessions, setSessions] = useState<DutyLoginSession[]>(profile.sessions);
  const [statusFilter, setStatusFilter] = useState<'All' | 'Verified' | 'Flagged'>('All');
  const [selectedSession, setSelectedSession] = useState<DutyLoginSession | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Filter sessions
  const filteredSessions = sessions.filter((s) => {
    if (statusFilter === 'All') return true;
    if (statusFilter === 'Verified') return s.status === 'Verified';
    if (statusFilter === 'Flagged') return s.status === 'Under Review' || s.status === 'Mismatch Flagged' || s.status === 'Duty Blocked';
    return true;
  });

  // Calculate metrics
  const totalSessions = sessions.length;
  const verifiedCount = sessions.filter((s) => s.status === 'Verified').length;
  const flaggedCount = sessions.filter((s) => s.status !== 'Verified').length;
  const avgMatchScore =
    totalSessions > 0
      ? Math.round(sessions.reduce((acc, s) => acc + s.faceMatchScore, 0) / totalSessions)
      : 96;

  const handleApproveSession = (sessionId: string) => {
    setSessions((prev) =>
      prev.map((s) => (s.sessionId === sessionId ? { ...s, status: 'Verified' } : s))
    );
    toast.success('Duty Approved', `Session ${sessionId} has been verified.`);
    if (selectedSession?.sessionId === sessionId) {
      setSelectedSession((prev) => (prev ? { ...prev, status: 'Verified' } : null));
    }
  };

  const handleBlockSession = (sessionId: string) => {
    setSessions((prev) =>
      prev.map((s) => (s.sessionId === sessionId ? { ...s, status: 'Duty Blocked' } : s))
    );
    toast.error('Duty Blocked', `Session ${sessionId} has been blocked.`);
    if (selectedSession?.sessionId === sessionId) {
      setSelectedSession((prev) => (prev ? { ...prev, status: 'Duty Blocked' } : null));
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
      key: 'matchScore',
      header: 'AI Match Score',
      className: 'min-w-[140px] whitespace-nowrap',
      render: (s) => {
        let badgeColor = 'bg-emerald-50 text-emerald-800 border-emerald-200';
        let barColor = 'bg-emerald-500';
        let Icon = CheckCircle2;

        if (s.faceMatchScore < 60) {
          badgeColor = 'bg-rose-50 text-rose-800 border-rose-200';
          barColor = 'bg-rose-500';
          Icon = XCircle;
        } else if (s.faceMatchScore < 85) {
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
                <span>{s.faceMatchScore}% Match</span>
              </span>
            </div>
            <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${barColor}`}
                style={{ width: `${s.faceMatchScore}%` }}
              />
            </div>
          </div>
        );
      },
    },
    {
      key: 'locationDevice',
      header: 'Location & Device',
      className: 'min-w-[220px]',
      render: (s) => (
        <div className="space-y-1 max-w-[220px]">
          {/* Location with Hover Tooltip */}
          <div className="relative group/loc inline-block max-w-full">
            <div className="flex items-center gap-1.5 text-xs text-slate-900 font-medium cursor-pointer">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate max-w-[180px] hover:text-[#023526] hover:underline underline-offset-2 transition-colors">
                {s.location}
              </span>
            </div>

            {/* Hover Tooltip Popup */}
            <div className="absolute bottom-full left-0 mb-1.5 hidden group-hover/loc:flex flex-col items-start z-50 pointer-events-none min-w-[210px] max-w-[280px] animate-in fade-in zoom-in-95 duration-100">
              <div className="bg-slate-900 text-white text-[11px] font-medium px-2.5 py-1.5 rounded-lg shadow-xl border border-slate-700/80 leading-snug whitespace-normal">
                <div className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mb-0.5 flex items-center gap-1">
                  <MapPin className="w-2.5 h-2.5 text-emerald-400" />
                  Full Address
                </div>
                {s.location}
                {s.gpsCoordinates && (
                  <div className="text-[9.5px] text-slate-400 font-mono mt-1 pt-1 border-t border-slate-800">
                    GPS: {s.gpsCoordinates}
                  </div>
                )}
              </div>
              {/* Arrow */}
              <div className="w-2 h-2 bg-slate-900 border-r border-b border-slate-700/80 rotate-45 -mt-1 ml-3" />
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 truncate" title={s.deviceModel}>
            <Smartphone className="w-3 h-3 text-slate-400 shrink-0" />
            <span className="truncate">{s.deviceModel}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'shiftInfo',
      header: 'Shift Duration',
      className: 'w-[140px] whitespace-nowrap',
      render: (s) => (
        <div className="space-y-0.5">
          <div className="text-xs font-semibold text-slate-800">{s.shiftDuration}</div>
          <div className="text-[11px] text-slate-500">{s.tripsCompleted} trips served</div>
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

          {s.status !== 'Verified' && (
            <button
              onClick={() => handleApproveSession(s.sessionId)}
              className="p-1.5 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 rounded-md transition-all shadow-2xs cursor-pointer"
              title="Approve Session"
            >
              <Check className="w-3.5 h-3.5" />
            </button>
          )}

          {s.status !== 'Duty Blocked' && (
            <button
              onClick={() => handleBlockSession(s.sessionId)}
              className="p-1.5 text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200/80 rounded-md transition-all shadow-2xs cursor-pointer"
              title="Block Session"
            >
              <Ban className="w-3.5 h-3.5" />
            </button>
          )}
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
              <img
                src={profile.kycPhoto}
                alt={profile.name}
                className="w-16 h-16 rounded-xl object-cover border-2 border-emerald-500 shadow-xs group-hover:scale-105 group-hover:ring-2 group-hover:ring-[#023526]/20 transition-all"
              />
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
          <div className="grid grid-cols-3 gap-3 w-full md:w-auto">
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/80 text-center min-w-[90px]">
              <span className="text-[10.5px] font-semibold text-slate-500 block uppercase">
                Total Shifts
              </span>
              <span className="text-sm font-bold text-slate-800">{profile.totalShifts}</span>
            </div>

            <div className="bg-emerald-50 p-3 rounded-lg border border-emerald-200/80 text-center min-w-[90px]">
              <span className="text-[10.5px] font-semibold text-emerald-700 block uppercase">
                Avg Match
              </span>
              <span className="text-sm font-bold text-emerald-900">{avgMatchScore}%</span>
            </div>

            <div className="bg-amber-50 p-3 rounded-lg border border-amber-200/80 text-center min-w-[90px]">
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
        data={filteredSessions}
        keyExtractor={(item) => item.sessionId}
        pageSize={10}
        pageSizeOptions={[5, 10, 20]}
        searchPlaceholder="Search login sessions by date, location, or device..."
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
          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'All' | 'Verified' | 'Flagged')}
              className="appearance-none bg-white border border-slate-300 text-slate-800 text-xs font-semibold rounded-lg pl-8 pr-8 py-2 hover:border-slate-400 focus:outline-none focus:border-slate-600 cursor-pointer shadow-2xs transition-all"
              title="Filter by status"
            >
              <option value="All">All Logins ({totalSessions})</option>
              <option value="Verified">Verified ({verifiedCount})</option>
              <option value="Flagged">Flagged / Review ({flaggedCount})</option>
            </select>
            <Filter className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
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
              {/* Score Banner */}
              <div
                className={`p-4 rounded-xl border flex items-center justify-between ${selectedSession.faceMatchScore >= 85
                  ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                  : selectedSession.faceMatchScore >= 60
                    ? 'bg-amber-50/80 border-amber-200 text-amber-950'
                    : 'bg-rose-50/80 border-rose-200 text-rose-950'
                  }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${selectedSession.faceMatchScore >= 85
                      ? 'bg-emerald-600 text-white'
                      : selectedSession.faceMatchScore >= 60
                        ? 'bg-amber-600 text-white'
                        : 'bg-rose-600 text-white'
                      }`}
                  >
                    {selectedSession.faceMatchScore}%
                  </div>
                  <div>
                    <div className="text-xs font-bold">
                      {selectedSession.faceMatchScore >= 85
                        ? 'High Confidence Match'
                        : selectedSession.faceMatchScore >= 60
                          ? 'Moderate Confidence - Review Recommended'
                          : 'Face Mismatch Detected (Possible Proxy Driver)'}
                    </div>
                    <div className="text-[11px] opacity-80 mt-0.5">
                      Liveness Test:{' '}
                      <span className="font-semibold">
                        {selectedSession.livenessPassed ? 'Passed (Live Human Face)' : 'Failed'}
                      </span>
                    </div>
                  </div>
                </div>

                <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-white/80 border border-current shadow-2xs">
                  {selectedSession.status}
                </span>
              </div>

              {/* Side-by-Side Images */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Registered KYC Photo */}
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
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/80 space-y-2.5">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Session Metadata
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                  <div className='space-y-2'>
                    <span className="text-slate-500 font-medium block text-[11px]">Capture Timestamp</span>
                    <span className="font-semibold text-slate-800">
                      {selectedSession.date} - {selectedSession.loginTime}
                    </span>
                  </div>
                  <div className='space-y-2'>
                    <span className="text-slate-500 font-medium block text-[11px]">GPS Location</span>
                    <span className="font-semibold text-slate-800 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {selectedSession.location}
                    </span>
                  </div>
                  <div className='space-y-2'>
                    <span className="text-slate-500 font-medium block text-[11px]">Device Hardware</span>
                    <span className="font-semibold text-slate-800 flex items-center gap-1">
                      <Smartphone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {selectedSession.deviceModel}
                    </span>
                  </div>
                  {/* <div>
                    <span className="text-slate-500 block text-[11px]">Network IP & App Build</span>
                    <span className="font-semibold text-slate-800 font-mono text-[11px]">
                      {selectedSession.ipAddress} • {selectedSession.appVersion}
                    </span>
                  </div> */}
                </div>

                {selectedSession.notes && (
                  <div className="pt-2 border-t border-slate-200 text-xs">
                    <span className="text-slate-500 block text-[11px]">Audit Note</span>
                    <p className="text-amber-800 font-medium mt-0.5">{selectedSession.notes}</p>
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
                  onClick={() => handleBlockSession(selectedSession.sessionId)}
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors shadow-2xs cursor-pointer"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>Block Shift Access</span>
                </button>
                <button
                  onClick={() => handleApproveSession(selectedSession.sessionId)}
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

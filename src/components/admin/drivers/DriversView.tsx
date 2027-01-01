'use client';

import React, { useState, useEffect } from 'react';
import { useRentalStore } from '@/store/useRentalStore';
import { useDriverStore } from '@/store/useDriverStore';
import Link from 'next/link';
import DataTable, { Column } from '@/components/ui/DataTable';
import MetricCard, { MetricCardProps } from '@/components/ui/MetricCard';
import { Driver } from '@/types';
import {
  Car,
  Search,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  ShieldAlert,
  Award,
  Eye,
  UserCheck,
  UserX,
  Lock,
  Unlock,
  Users,
  Clock,
  AlertCircle,
  Star,
  Filter,
  ChevronDown,
} from 'lucide-react';

interface DriversViewProps {
  filter?: string;
}

const mapFilterToTab = (f?: string): string => {
  if (!f || f === 'all') return 'All';
  const lower = f.toLowerCase().trim();
  if (
    lower === 'pending' ||
    lower === 'pending approval' ||
    lower === 'pending-approval' ||
    lower === 'drivers-pending'
  ) {
    return 'Pending Approval';
  }
  if (lower === 'approved' || lower === 'verified' || lower === 'drivers-approved') {
    return 'Approved';
  }
  if (
    lower === 'online' ||
    lower === 'online duty' ||
    lower === 'duty' ||
    lower === 'drivers-online'
  ) {
    return 'Online';
  }
  if (
    lower === 'suspended' ||
    lower === 'rejected' ||
    lower === 'drivers-suspended'
  ) {
    return 'Suspended';
  }
  if (lower === 'offline') return 'Offline';
  if (lower === 'available') return 'Available';
  if (lower === 'busy') return 'Busy';
  return 'All';
};

const isDummyAvatar = (url?: string) => {
  if (!url || !url.trim()) return true;
  const lower = url.toLowerCase();
  return (
    lower.includes('unsplash.com') ||
    lower.includes('randomuser.me') ||
    lower.includes('pravatar.cc') ||
    lower.includes('ui-avatars.com') ||
    lower.includes('dicebear.com') ||
    lower.includes('placeholder')
  );
};

const getInitials = (name?: string) => {
  if (!name) return 'D';
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
};

function DriverAvatar({ name, avatar }: { name?: string; avatar?: string }) {
  const [imgFailed, setImgFailed] = useState(false);
  const showFallback = imgFailed || isDummyAvatar(avatar);

  if (showFallback) {
    return (
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-semibold text-white">
        {getInitials(name)}
      </div>
    );
  }

  return (
    <img
      src={avatar}
      alt={name || 'Driver'}
      onError={() => setImgFailed(true)}
      className="h-8 w-8 rounded-full object-cover ring-1 ring-[#e5e7eb] shrink-0"
    />
  );
}

export default function DriversView({ filter }: DriversViewProps = {}) {
  const {
    activeTab,
    drivers: fallbackDrivers,
    approveDriver,
    rejectDriver,
    suspendDriver,
    activateDriver,
    setActiveTab,
    setSelectedDriverId,
  } = useRentalStore();

  const {
    drivers: storeDrivers,
    pagination,
    counts,
    isLoading: isStoreLoading,
    fetchDrivers,
    updateDriverStatus,
  } = useDriverStore();

  const [activeTabFilter, setActiveTabFilter] = useState<string>(() =>
    mapFilterToTab(filter || activeTab)
  );
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const mapTabToApiStatus = (tab: string): string => {
    switch (tab) {
      case 'Pending Approval':
        return 'pending';
      case 'Approved':
        return 'approved';
      case 'Online':
        return 'online';
      case 'Offline':
        return 'offline';
      case 'Suspended':
        return 'suspended';
      case 'Rejected':
        return 'rejected';
      default:
        return 'all';
    }
  };

  const dbDrivers: Driver[] = storeDrivers.length > 0 ? storeDrivers : fallbackDrivers;

  const handleUpdateDriverStatus = async (id: string, newStatus: string) => {
    await updateDriverStatus(id, newStatus);
    fetchDrivers({
      page: currentPage,
      limit: pageSize,
      search: searchQuery.trim() || undefined,
      status: mapTabToApiStatus(activeTabFilter),
    });
  };

  // Keep active tab filter in sync when filter prop or store activeTab changes
  useEffect(() => {
    const newTab = mapFilterToTab(filter || activeTab);
    setActiveTabFilter(newTab);
    setCurrentPage(1);
  }, [filter, activeTab]);

  // Dynamic server-side API filtering: fetches directly from backend whenever status, search, or page changes
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDrivers({
        page: currentPage,
        limit: pageSize,
        search: searchQuery.trim() || undefined,
        status: mapTabToApiStatus(activeTabFilter),
      });
    }, 250);

    return () => clearTimeout(timer);
  }, [activeTabFilter, currentPage, pageSize, searchQuery, fetchDrivers]);

  const handleTabFilterChange = (tab: string) => {
    if (tab === activeTabFilter) return;
    setActiveTabFilter(tab);
    setCurrentPage(1);
  };

  const effectiveStatus = activeTabFilter;

  const filterTabs = [
    'All',
    'Pending Approval',
    'Approved',
    'Online',
    'Offline',
    'Suspended',
    'Rejected',
  ];

  const columns: Column<Driver>[] = [
    {
      key: 'driverId',
      header: 'Driver ID',
      className: 'w-px whitespace-nowrap',
      render: (d) => (
        <Link
          href={`/admin/drivers/${d.id}`}
          className="font-semibold text-[#111827] hover:text-[#6366f1] transition-colors whitespace-nowrap"
        >
          {d.driverId || d.id}
        </Link>
      ),
    },
    {
      key: 'name',
      header: 'Driver',
      className: 'min-w-[190px]',
      render: (d) => (
        <div className="flex items-center gap-2.5">
          <DriverAvatar name={d.name} avatar={d.avatar} />
          <div className="min-w-0">
            <p className="truncate font-medium text-[#111827]">{d.name}</p>
            <p className="truncate text-xs text-[#6b7280] tabular-nums">
              {d.phone} · ★ {d.rating}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      className: 'w-px whitespace-nowrap',
      render: (d) => (
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${d.status === 'Approved'
            ? 'bg-[#10b981]/10 text-[#10b981]'
            : d.status === 'Pending Approval'
              ? 'bg-[#f59e0b]/10 text-[#f59e0b]'
              : d.status === 'Suspended' || d.status === 'Rejected'
                ? 'bg-[#ef4444]/10 text-[#ef4444]'
                : 'bg-[#f3f4f6] text-[#374151]'
            }`}
        >
          {d.status}
        </span>
      ),
    },
    {
      key: 'dutyStatus',
      header: 'Duty',
      className: 'min-w-[120px] whitespace-nowrap pr-6',
      render: (d) => (
        <div className="inline-flex items-center gap-2 whitespace-nowrap">
          <span
            className={`h-2 w-2 rounded-full shrink-0 ${d.dutyStatus === 'Online' ? 'bg-[#10b981]' : 'bg-[#d1d5db]'
              }`}
          />
          <span className={`text-sm font-medium ${d.dutyStatus === 'Online' ? 'text-[#111827]' : 'text-[#6b7280]'}`}>
            {d.dutyStatus}
          </span>
        </div>
      ),
    },
    {
      key: 'subscription',
      header: 'Subscription',
      className: 'min-w-[190px] whitespace-nowrap px-6',
      render: (d) =>
        d.subscription.status !== 'None' ? (
          <div className="space-y-0.5 whitespace-nowrap">
            <p className="font-medium text-[#111827] flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-[#f59e0b] shrink-0" />
              <span>{d.subscription.planName}</span>
            </p>
            <p
              className={`text-xs ${d.subscription.status === 'Active'
                ? 'text-[#10b981]'
                : d.subscription.status === 'Expiring Soon'
                  ? 'text-[#f59e0b]'
                  : 'text-[#ef4444]'
                }`}
            >
              {d.subscription.status} · Exp {d.subscription.expiryDate}
            </p>
          </div>
        ) : (
          <span className="inline-flex items-center rounded-full bg-[#ef4444]/10 px-2.5 py-0.5 text-xs font-medium text-[#ef4444] whitespace-nowrap">
            No Pass
          </span>
        ),
    },
    {
      key: 'verification',
      header: 'DL Verification',
      className: 'min-w-[190px] pl-6',
      render: (d) => (
        <div className="space-y-1">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${d.verification.status === 'Verified'
              ? 'bg-[#10b981]/10 text-[#10b981]'
              : 'bg-[#f59e0b]/10 text-[#f59e0b]'
              }`}
          >
            {d.verification.status}
          </span>
          {d.verification.licenseNumber && (
            <p className="text-xs text-[#6b7280] font-mono truncate">
              {d.verification.licenseNumber}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'completedBookings',
      header: 'Trips',
      className: 'whitespace-nowrap',
      render: (d) => (
        <span className="text-sm font-medium text-[#374151] tabular-nums">
          {d.completedBookings}
        </span>
      ),
    },
    {
      key: 'earnings',
      header: 'Earnings',
      className: 'whitespace-nowrap',
      render: (d) => (
        <span className="font-semibold text-[#111827] tabular-nums">
          ₹{d.earnings.total.toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (d) => (
        <div className="flex items-center justify-end gap-1">
          <Link
            href={`/admin/drivers/${d.id}`}
            className="flex h-8 w-8 items-center justify-center rounded-md bg-[#023526]/10 text-[#023526] transition-colors hover:bg-[#023526]/20 cursor-pointer"
            title="View Driver Details"
            aria-label="View driver"
          >
            <Eye className="h-4 w-4" />
          </Link>
        </div>
      ),
    },
  ];

  // Dynamic Header Info per Active Filter
  let headerTag = 'Driver Management • Fleet Directory';
  let headerTitle = 'All Driver Profiles & Fleet Roster';
  let headerSubtitle = 'Manage driver accounts, background verification status, duty availability, and pass subscriptions.';

  if (effectiveStatus === 'Pending Approval') {
    headerTag = 'Driver Onboarding • Verification Queue';
    headerTitle = 'Pending Driver Applications';
    headerSubtitle = 'Review driving license documents, ID proofs, and approve or reject driver onboarding requests.';
  } else if (effectiveStatus === 'Approved') {
    headerTag = 'Active Fleet • Verified Drivers';
    headerTitle = 'Approved & Active Driver Directory';
    headerSubtitle = 'Monitor active subscription passes, completed trips, and driver profile details.';
  } else if (effectiveStatus === 'Online') {
    headerTag = 'Live Duty • Dispatch Roster';
    headerTitle = 'Online Duty Drivers';
    headerSubtitle = 'Real-time duty availability, GPS locations, and current trip assignment status.';
  } else if (effectiveStatus === 'Suspended' || effectiveStatus === 'Rejected') {
    headerTag = 'Account Security • Blocked Fleet';
    headerTitle = 'Suspended & Rejected Driver Accounts';
    headerSubtitle = 'Manage blocked drivers, failed DL verifications, and reactivate accounts.';
  }

  // Dynamic Metrics depending on Active Filter
  const totalCount = counts?.total ?? dbDrivers.length;
  const pendingCount =
    counts?.pending ??
    dbDrivers.filter((d) => d.status === 'Pending Approval' || (d as any).status === 'pending').length;
  const approvedCount =
    counts?.approved ??
    dbDrivers.filter((d) => d.status === 'Approved' || (d as any).status === 'verified').length;
  const onlineCount =
    counts?.online ??
    dbDrivers.filter((d) => d.dutyStatus === 'Online' || (d as any).isOnline === true).length;
  const suspendedCount =
    counts?.suspended ??
    dbDrivers.filter(
      (d) =>
        d.status === 'Suspended' ||
        d.status === 'Rejected' ||
        (d as any).status === 'suspended' ||
        (d as any).status === 'rejected'
    ).length;

  const renderTopStats = () => {
    let cards: MetricCardProps[] = [];
    let gridColsClass = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4';

    if (effectiveStatus === 'Pending Approval') {
      cards = [
        {
          label: 'Pending Applications',
          value: pendingCount,
          icon: UserCheck,
          accentColor: 'amber',
          valueColor: 'text-amber-700',
        },
        {
          label: 'DL Verified',
          value: dbDrivers.filter((d) => d.verification.status === 'Verified').length,
          icon: ShieldCheck,
          accentColor: 'emerald',
          valueColor: 'text-emerald-700',
        },
        {
          label: 'DL Review Pending',
          value: dbDrivers.filter((d) => d.verification.status === 'Pending').length,
          icon: Clock,
          accentColor: 'sky',
          valueColor: 'text-sky-700',
        },
        {
          label: 'Required Action',
          value: pendingCount,
          icon: AlertCircle,
          accentColor: 'rose',
          valueColor: 'text-rose-700',
        },
      ];
    } else if (effectiveStatus === 'Approved') {
      cards = [
        {
          label: 'Approved Fleet',
          value: approvedCount,
          icon: ShieldCheck,
          accentColor: 'emerald',
          valueColor: 'text-emerald-700',
        },
        {
          label: 'Active Subscriptions',
          value: dbDrivers.filter((d) => d.subscription?.status === 'Active').length,
          icon: Award,
          accentColor: 'amber',
          valueColor: 'text-slate-900',
        },
        {
          label: 'Expiring Passes',
          value: dbDrivers.filter((d) => d.subscription?.status === 'Expiring Soon').length,
          icon: Clock,
          accentColor: 'amber',
          valueColor: 'text-amber-700',
        },
        {
          label: 'Total Completed Trips',
          value: dbDrivers.reduce((acc, d) => acc + (d.completedBookings || 0), 0),
          icon: CheckCircle2,
          accentColor: 'slate',
          valueColor: 'text-slate-900',
        },
      ];
    } else if (effectiveStatus === 'Online') {
      const avgRating =
        dbDrivers.length > 0
          ? (dbDrivers.reduce((a, b) => a + (b.rating || 5), 0) / dbDrivers.length).toFixed(1)
          : '5.0';
      cards = [
        {
          label: 'Online Duty Fleet',
          value: onlineCount,
          icon: Car,
          accentColor: 'sky',
          iconColor: 'animate-pulse',
          valueColor: 'text-sky-700',
        },
        {
          label: 'Available Drivers',
          value: dbDrivers.filter((d) => d.availability === 'Available').length,
          icon: UserCheck,
          accentColor: 'emerald',
          valueColor: 'text-emerald-700',
        },
        {
          label: 'On Trip / Busy',
          value: dbDrivers.filter((d) => d.availability === 'Busy').length,
          icon: Clock,
          accentColor: 'amber',
          valueColor: 'text-amber-700',
        },
        {
          label: 'Avg Duty Rating',
          value: avgRating,
          icon: Star,
          accentColor: 'amber',
          iconColor: 'fill-amber-400',
          valueColor: 'text-amber-600',
        },
      ];
    } else if (effectiveStatus === 'Suspended' || effectiveStatus === 'Rejected') {
      gridColsClass = 'grid grid-cols-1 sm:grid-cols-3 gap-4';
      cards = [
        {
          label: 'Suspended Accounts',
          value: dbDrivers.filter(
            (d) => d.status === 'Suspended' || (d as any).status === 'suspended'
          ).length,
          icon: UserX,
          accentColor: 'amber',
          valueColor: 'text-amber-700',
        },
        {
          label: 'Rejected Applications',
          value: dbDrivers.filter(
            (d) => d.status === 'Rejected' || (d as any).status === 'rejected'
          ).length,
          icon: AlertCircle,
          accentColor: 'rose',
          valueColor: 'text-rose-700',
        },
        {
          label: 'Total Blocked Drivers',
          value: suspendedCount,
          icon: UserX,
          accentColor: 'slate',
          valueColor: 'text-slate-900',
        },
      ];
    } else {
      gridColsClass = 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4';
      cards = [
        {
          label: 'Total Fleet',
          value: totalCount,
          icon: Users,
          accentColor: 'indigo',
          valueColor: 'text-[#111827]',
        },
        {
          label: 'Approved',
          value: approvedCount,
          icon: ShieldCheck,
          accentColor: 'emerald',
          valueColor: 'text-[#111827]',
        },
        {
          label: 'Pending',
          value: pendingCount,
          icon: UserCheck,
          accentColor: 'amber',
          valueColor: 'text-[#111827]',
        },
        {
          label: 'Online Duty',
          value: onlineCount,
          icon: Car,
          accentColor: 'blue',
          iconColor: 'animate-pulse',
          valueColor: 'text-[#111827]',
        },
        {
          label: 'Suspended',
          value: suspendedCount,
          icon: UserX,
          accentColor: 'rose',
          valueColor: 'text-[#111827]',
        },
      ];
    }

    return (
      <div className={gridColsClass}>
        {cards.map((card) => (
          <MetricCard key={card.label} {...card} />
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Header Summary Banner */}
      {/* <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold text-[#c5a880] uppercase tracking-wider">
            {headerTag}
          </span>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">{headerTitle}</h2>
          <p className="text-xs text-slate-500 mt-0.5">{headerSubtitle}</p>
        </div>
      </div> */}

      {/* Top Stats Band */}
      {renderTopStats()}

      <DataTable<Driver>
        columns={columns}
        data={storeDrivers.length > 0 ? storeDrivers : (isStoreLoading ? [] : fallbackDrivers)}
        keyExtractor={(d) => d.id}
        pageSize={pageSize}
        isLoading={isStoreLoading}
        minLoadingDurationMs={200}
        searchPlaceholder="Search driver name, phone, email, driver ID..."
        serverSearch={true}
        searchValue={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          setCurrentPage(1);
        }}
        serverPagination={{
          currentPage: pagination?.page || currentPage,
          totalPages: pagination?.totalPages || 1,
          totalItems: pagination?.total ?? (storeDrivers.length || fallbackDrivers.length),
          onPageChange: (newPage) => setCurrentPage(newPage),
          onPageSizeChange: (newPageSize) => {
            setPageSize(newPageSize);
            setCurrentPage(1);
          },
        }}
        emptyMessage={`No drivers found for ${effectiveStatus === 'All' ? 'the current list' : effectiveStatus}.`}
        headerActions={
          <div className="relative inline-flex items-center">
            <div className="relative">

              {/* <span className="text-[11px] font-bold text-[#c5a880] uppercase tracking-wider">
                {headerTag}
              </span> */}
              {filter && filter === 'all' && (
                <div>
                  <select
                    value={effectiveStatus}
                    onChange={(e) => handleTabFilterChange(e.target.value)}
                    className="appearance-none h-9 bg-white border border-[#e5e7eb] text-[#111827] text-sm font-medium rounded-lg pl-8 pr-8 hover:border-[#d1d5db] focus:outline-none focus:ring-2 focus:ring-[#6366f1] cursor-pointer transition-colors"
                    title="Filter by status"
                  >
                    {filterTabs.map((tab) => {
                      let count: number | undefined = undefined;
                      if (tab === 'All') count = totalCount;
                      else if (tab === 'Pending Approval') count = pendingCount;
                      else if (tab === 'Approved') count = approvedCount;
                      else if (tab === 'Online') count = onlineCount;
                      else if (tab === 'Suspended') count = suspendedCount;

                      return (
                        <option key={tab} value={tab} className="py-1 text-slate-800">
                          {tab}
                        </option>
                      );
                    })}
                  </select>


                  <Filter className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              )}
            </div>
          </div>
        }
      />
    </div>
  );
}

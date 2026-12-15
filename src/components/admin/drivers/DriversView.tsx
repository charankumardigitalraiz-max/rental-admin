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
          className="font-mono text-xs font-semibold text-slate-900 hover:text-emerald-700 hover:underline whitespace-nowrap"
        >
          {d.driverId || d.id}
        </Link>
      ),
    },
    {
      key: 'name',
      header: 'Driver Profile',
      className: 'min-w-[180px]',
      render: (d) => (
        <div className="flex items-center gap-3">
          <img src={d.avatar} alt={d.name} className="w-9 h-9 rounded-full object-cover ring-2 ring-slate-100 shrink-0" />
          <div>
            <div className="font-bold text-slate-900">{d.name}</div>
            <div className="text-[10px] text-slate-400">{d.phone} • ⭐ {d.rating}</div>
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
          className={`inline-block whitespace-nowrap px-2.5 py-1 rounded text-[10px] font-bold ${d.status === 'Approved'
            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            : d.status === 'Pending Approval'
              ? 'bg-amber-50 text-amber-700 border border-amber-200'
              : d.status === 'Suspended'
                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                : 'bg-slate-100 text-slate-600'
            }`}
        >
          {d.status}
        </span>
      ),
    },
    {
      key: 'dutyStatus',
      header: 'Duty / Availability',
      className: 'w-px whitespace-nowrap',
      render: (d) => (
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <span
            className={`w-2 h-2 rounded-full ${d.dutyStatus === 'Online' ? 'bg-emerald-500' : 'bg-slate-300'
              }`}
          ></span>
          <span className="font-semibold text-slate-800">{d.dutyStatus}</span>
          {/* <span className="text-[10px] text-slate-400">({d.availability})</span> */}
        </div>
      ),
    },
    {
      key: 'subscription',
      header: 'Subscription Pass',
      className: 'w-px whitespace-nowrap',
      render: (d) =>
        d.subscription.status !== 'None' ? (
          <div className="whitespace-nowrap">
            <span className="font-bold text-slate-900 flex items-center gap-1">
              <Award className="w-3.5 h-3.5 text-amber-500 shrink-0" /> {d.subscription.planName}
            </span>
            <span
              className={`text-[10px] font-semibold ${d.subscription.status === 'Active'
                ? 'text-emerald-600'
                : d.subscription.status === 'Expiring Soon'
                  ? 'text-amber-600 font-bold'
                  : 'text-rose-600'
                }`}
            >
              {d.subscription.status} (Exp: {d.subscription.expiryDate})
            </span>
          </div>
        ) : (
          <span className="inline-block whitespace-nowrap text-rose-600 font-bold text-[10px] bg-rose-50 px-2.5 py-1 rounded border border-rose-200">
            No Subscription Pass
          </span>
        ),
    },
    {
      key: 'verification',
      header: 'DL Verification',
      className: 'min-w-[170px]',
      render: (d) => (
        <span
          className={`inline-block whitespace-nowrap px-2.5 py-1 rounded text-[10px] font-bold ${d.verification.status === 'Verified'
            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            : 'bg-amber-50 text-amber-700 border border-amber-200'
            }`}
        >
          {d.verification.status} ({d.verification.licenseNumber})
        </span>
      ),
    },
    {
      key: 'completedBookings',
      header: 'Completed Trips',
      render: (d) => <span className="font-bold text-slate-900">{d.completedBookings} Trips</span>,
    },
    {
      key: 'earnings',
      header: 'Total Earnings',
      render: (d) => (
        <span className="font-bold text-slate-900">
          ₹{d.earnings.total.toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'center',
      render: (d) => (
        <div className="flex items-center justify-center gap-1.5">
          <Link
            href={`/admin/drivers/${d.id}`}
            className="p-1.5 bg-indigo-50 hover:bg-indigo-600 text-indigo-600 hover:text-white rounded-md border border-indigo-200 hover:border-indigo-600 transition-all inline-flex items-center justify-center shadow-2xs active:scale-95 cursor-pointer"
            title="View Driver Details"
          >
            <Eye className="w-4 h-4" />
          </Link>

          {/* {d.status === 'Pending Approval' && (
            <>
              <button
                onClick={() => {
                  approveDriver(d.id);
                  handleUpdateDriverStatus(d.id, 'Approved');
                }}
                className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold rounded shadow-xs transition-colors cursor-pointer"
                title="Approve Driver"
              >
                Approve
              </button>
              <button
                onClick={() => {
                  rejectDriver(d.id);
                  handleUpdateDriverStatus(d.id, 'Rejected');
                }}
                className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold rounded shadow-xs transition-colors cursor-pointer"
                title="Reject Driver"
              >
                Reject
              </button>
            </>
          )} */}

          {/* {d.status === 'Approved' && (
            <button
              onClick={() => {
                suspendDriver(d.id);
                handleUpdateDriverStatus(d.id, 'Suspended');
              }}
              className="px-2 py-1 bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-bold rounded shadow-xs transition-colors cursor-pointer"
              title="Suspend Driver"
            >
              Suspend
            </button>
          )} */}

          {/* {d.status === 'Suspended' && (
            <button
              onClick={() => {
                activateDriver(d.id);
                handleUpdateDriverStatus(d.id, 'Approved');
              }}
              className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold rounded shadow-xs transition-colors cursor-pointer"
              title="Re-activate Driver"
            >
              Activate
            </button>
          )} */}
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
          accentColor: 'emerald',
          valueColor: 'text-slate-900',
        },
        {
          label: 'Approved',
          value: approvedCount,
          icon: ShieldCheck,
          accentColor: 'emerald',
          valueColor: 'text-emerald-700',
        },
        {
          label: 'Pending',
          value: pendingCount,
          icon: UserCheck,
          accentColor: 'amber',
          valueColor: 'text-amber-700',
        },
        {
          label: 'Online Duty',
          value: onlineCount,
          icon: Car,
          accentColor: 'sky',
          iconColor: 'animate-pulse',
          valueColor: 'text-sky-700',
        },
        {
          label: 'Suspended',
          value: suspendedCount,
          icon: UserX,
          accentColor: 'rose',
          valueColor: 'text-rose-700',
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
                    className="appearance-none bg-white border border-slate-200 text-slate-800 text-xs font-semibold rounded-lg pl-8 pr-8 py-2 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer shadow-2xs transition-all"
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

'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import DataTable, { Column } from '@/components/ui/DataTable';
import MetricCard, { MetricCardProps } from '@/components/ui/MetricCard';
import SmartAvatar from '@/components/ui/SmartAvatar';
import { DriverSubscription } from '@/types';
import { useDriverSubscriptionStore } from '@/store/useDriverSubscriptionStore';
import { useToast } from '@/context/ToastContext';
import {
  Award,
  Filter,
  Eye,
  CheckCircle2,
  Clock,
  AlertCircle,
  RefreshCw,
  Phone,
  ShieldCheck,
  ChevronDown,
} from 'lucide-react';

export default function DriverSubscriptionsView() {
  const { toast } = useToast();
  const {
    subscriptions,
    stats,
    pagination,
    isLoading,
    isUpdating,
    statusFilter,
    setStatusFilter,
    fetchDriverSubscriptions,
    updateSubscriptionStatus,
  } = useDriverSubscriptionStore();

  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Debounce search input (350ms) to ensure smooth live typing
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 350);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Load/re-fetch subscriptions dynamically whenever debouncedSearch or statusFilter changes
  useEffect(() => {
    fetchDriverSubscriptions({
      page: 1,
      limit: pagination?.limit || 8,
      search: debouncedSearch.trim(),
      status: statusFilter,
    });
  }, [debouncedSearch, statusFilter, fetchDriverSubscriptions]);

  // Handle filter dropdown changes
  const handleStatusFilterChange = (newStatus: string) => {
    setStatusFilter(newStatus);
  };

  // Manual refresh with smooth visual feedback
  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const [res] = await Promise.all([
        fetchDriverSubscriptions(
          {
            page: pagination?.page || 1,
            limit: pagination?.limit || 8,
            search: debouncedSearch.trim(),
            status: statusFilter,
          },
          false
        ),
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]);
      if (res?.success) {
        toast.success('Subscriptions Refreshed', 'Latest driver passes loaded.');
      } else {
        toast.error('Refresh Failed', res?.error || 'Failed to refresh subscriptions.');
      }
    } catch (err: any) {
      toast.error('Refresh Failed', err.message || 'Network error.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const isTableLoading = isLoading || isRefreshing;

  // Quick status update for a subscription
  const handleStatusUpdate = async (sub: DriverSubscription, newStatus: DriverSubscription['subscriptionStatus']) => {
    if (sub.subscriptionStatus === newStatus) return;
    setUpdatingId(sub.id);
    const res = await updateSubscriptionStatus(sub.id, newStatus);
    setUpdatingId(null);
    if (res.success) {
      toast.success('Pass Status Updated', `${sub.driverName}'s pass is now "${newStatus}"`);
    } else {
      toast.error('Update Failed', res.error || 'Could not update subscription status');
    }
  };

  // Metric stats (using global stats from API, with fallback to calculating from current list)
  const totalSubscriptions = stats?.totalSubscriptions ?? subscriptions.length;
  const activePasses =
    stats?.activePasses ?? subscriptions.filter((s) => s.subscriptionStatus === 'Active').length;
  const expiringSoonPasses =
    stats?.expiringSoonPasses ?? subscriptions.filter((s) => s.subscriptionStatus === 'Expiring Soon').length;
  const expiredPasses =
    stats?.expiredPasses ?? subscriptions.filter((s) => s.subscriptionStatus === 'Expired').length;

  const totalPassRevenue =
    stats?.totalPassRevenue ??
    subscriptions
      .filter((s) => s.paymentStatus === 'Successful')
      .reduce((acc, s) => acc + (s.amount || 0), 0);

  const activePassRevenue =
    stats?.activePassRevenue ??
    subscriptions
      .filter((s) => s.subscriptionStatus === 'Active' && s.paymentStatus === 'Successful')
      .reduce((acc, s) => acc + (s.amount || 0), 0);

  const statuses = ['All', 'Active', 'Expiring Soon', 'Expired', 'Cancelled', 'Suspended'];

  const columns: Column<DriverSubscription>[] = [
    {
      key: 'driverId',
      header: 'Driver ID',
      className: 'min-w-[110px] whitespace-nowrap',
      render: (sub) => {
        const profileId = sub.driverMongoId || (sub as any).driverMongoId || sub.id;
        return (
          <Link
            href={`/admin/drivers/${profileId}`}
            className="font-semibold text-[#111827] hover:text-[#6366f1] transition-colors whitespace-nowrap"
          >
            {sub.driverId || '--'}
          </Link>
        );
      },
    },
    {
      key: 'driverName',
      header: 'Driver',
      className: 'min-w-[190px] whitespace-nowrap',
      render: (sub) => {
        const profileId = sub.driverMongoId || (sub as any).driverMongoId || sub.id;
        return (
          <div className="flex items-center gap-2.5">
            <SmartAvatar name={sub.driverName} src={sub.driverAvatar} gradient="indigo" fallback="D" />
            <div className="min-w-0">
              <Link
                href={`/admin/drivers/${profileId}`}
                className="truncate font-medium text-[#111827] hover:text-[#6366f1] block transition-colors"
              >
                {sub.driverName}
              </Link>
              {(sub as any).driverPhone ? (
                <a
                  href={`tel:${(sub as any).driverPhone}`}
                  className="truncate block text-xs text-[#6b7280] hover:text-[#6366f1] tabular-nums transition-colors"
                >
                  {(sub as any).driverPhone}
                </a>
              ) : (
                <span className="text-xs text-[#6b7280]/70 block">No phone</span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: 'planName',
      header: 'Plan',
      className: 'min-w-[160px] whitespace-nowrap',
      render: (sub) => (
        <div className="whitespace-nowrap">
          <p className="font-medium text-[#111827] flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-[#f59e0b] shrink-0" />
            <span>{sub.planName}</span>
          </p>
          {(sub as any).transactionId && (
            <p className="text-xs text-[#6b7280] font-mono mt-0.5">
              {(sub as any).transactionId}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'startDate',
      header: 'Start Date',
      className: 'min-w-[115px] whitespace-nowrap',
      render: (sub) => (
        <span className="text-xs text-[#6b7280] whitespace-nowrap">
          {sub.startDate || '--'}
        </span>
      ),
    },
    {
      key: 'expiryDate',
      header: 'Expiry Date',
      className: 'min-w-[130px] whitespace-nowrap',
      render: (sub) => {
        const isExpiringSoon = sub.subscriptionStatus === 'Expiring Soon';
        const isExpired = sub.subscriptionStatus === 'Expired';
        return (
          <div className="whitespace-nowrap">
            <p className="text-sm text-[#111827]">{sub.expiryDate || '--'}</p>
            {isExpiringSoon && (
              <p className="text-xs text-[#f59e0b] font-medium mt-0.5">Renew soon</p>
            )}
            {isExpired && (
              <p className="text-xs text-[#ef4444] font-medium mt-0.5">Expired</p>
            )}
          </div>
        );
      },
    },
    {
      key: 'amount',
      header: 'Fee',
      className: 'min-w-[95px] whitespace-nowrap',
      render: (sub) => (
        <span className="font-semibold text-[#111827] tabular-nums whitespace-nowrap">
          ₹{(sub.amount || 0).toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      key: 'paymentStatus',
      header: 'Payment',
      align: 'center',
      className: 'min-w-[110px] whitespace-nowrap',
      render: (sub) => (
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${sub.paymentStatus === 'Successful'
            ? 'bg-[#10b981]/10 text-[#10b981]'
            : sub.paymentStatus === 'Pending'
              ? 'bg-[#f59e0b]/10 text-[#f59e0b]'
              : 'bg-[#ef4444]/10 text-[#ef4444]'
            }`}
        >
          {sub.paymentStatus}
        </span>
      ),
    },
    {
      key: 'subscriptionStatus',
      header: 'Status',
      align: 'center',
      className: 'min-w-[120px] whitespace-nowrap',
      render: (sub) => (
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${sub.subscriptionStatus === 'Active'
            ? 'bg-[#10b981]/10 text-[#10b981]'
            : sub.subscriptionStatus === 'Expiring Soon'
              ? 'bg-[#f59e0b]/10 text-[#f59e0b]'
              : sub.subscriptionStatus === 'Expired'
                ? 'bg-[#ef4444]/10 text-[#ef4444]'
                : sub.subscriptionStatus === 'Suspended'
                  ? 'bg-[#8b5cf6]/10 text-[#8b5cf6]'
                  : 'bg-[#f3f4f6] text-[#374151]'
            }`}
        >
          {sub.subscriptionStatus}
        </span>
      ),
    },
    {
      key: 'tripActivity',
      header: 'Trips',
      className: 'min-w-[130px] whitespace-nowrap',
      render: (sub) => (
        <div className="whitespace-nowrap">
          <p className="text-sm font-medium text-[#111827] tabular-nums">
            {sub.completedBookings || 0} completed
          </p>
          <p className="text-xs text-[#6b7280] tabular-nums">
            {sub.bookingsReceived || 0} requests
          </p>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      className: 'whitespace-nowrap',
      render: (sub) => {
        const profileId = sub.driverMongoId || (sub as any).driverMongoId || sub.id;
        return (
          <div className="flex justify-end">
            <Link
              href={`/admin/drivers/${profileId}`}
              className="flex h-8 w-8 items-center justify-center rounded-md bg-[#023526]/10 text-[#023526] transition-colors hover:bg-[#023526]/20 cursor-pointer"
              title="View Driver Profile"
              aria-label="View driver"
            >
              <Eye className="h-4 w-4" />
            </Link>
          </div>
        );
      },
    },
  ];

  const statCards: MetricCardProps[] = [
    {
      label: 'Total Pass Revenue',
      value: `₹${totalPassRevenue.toLocaleString('en-IN')}`,
      icon: Award,
      accentColor: 'indigo',
      valueColor: 'text-[#111827]',
      active: statusFilter === 'All',
      onClick: () => handleStatusFilterChange('All'),
    },
    {
      label: 'Active Passes',
      value: activePasses,
      icon: CheckCircle2,
      accentColor: 'emerald',
      valueColor: 'text-[#111827]',
      active: statusFilter === 'Active',
      onClick: () => handleStatusFilterChange('Active'),
    },
    {
      label: 'Expiring Soon',
      value: expiringSoonPasses,
      icon: Clock,
      accentColor: 'amber',
      valueColor: 'text-[#111827]',
      active: statusFilter === 'Expiring Soon',
      onClick: () => handleStatusFilterChange('Expiring Soon'),
    },
    {
      label: 'Expired Passes',
      value: expiredPasses,
      icon: AlertCircle,
      accentColor: 'rose',
      valueColor: 'text-rose-700',
      active: statusFilter === 'Expired',
      onClick: () => handleStatusFilterChange('Expired'),
    },
  ];

  return (
    <div className="space-y-6 pb-10">
      {/* Global Stat Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <MetricCard key={card.label} {...card} />
        ))}
      </div>

      {/* Driver Subscriptions Data Table */}
      <DataTable<DriverSubscription>
        columns={columns}
        data={subscriptions}
        keyExtractor={(sub) => sub.id || (sub as any)._id || String(Math.random())}
        pageSize={pagination?.limit || 8}
        pageSizeOptions={[5, 8, 15, 30]}
        isLoading={isTableLoading}
        minLoadingDurationMs={300}
        searchValue={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
        }}
        serverSearch={true}
        serverPagination={
          pagination
            ? {
              currentPage: pagination.page,
              totalPages: pagination.totalPages,
              totalItems: pagination.total,
              onPageChange: (newPage) =>
                fetchDriverSubscriptions({
                  page: newPage,
                  limit: pagination.limit,
                  search: debouncedSearch.trim(),
                  status: statusFilter,
                }),
              onPageSizeChange: (newLimit) =>
                fetchDriverSubscriptions({
                  page: 1,
                  limit: newLimit,
                  search: debouncedSearch.trim(),
                  status: statusFilter,
                }),
            }
            : undefined
        }
        searchPlaceholder="Search driver name, phone, plan or ID..."
        searchFilterKeys={['driverName', 'planName', 'driverId'] as any}
        emptyMessage="No driver subscription records match the selected criteria."
        headerActions={
          <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full sm:w-auto">
            {/* Status Filter */}
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Filter className="w-3.5 h-3.5" /> Status:
            </div>
            <select
              value={statusFilter}
              onChange={(e) => handleStatusFilterChange(e.target.value)}
              className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 font-medium text-slate-800 focus:outline-none focus:border-slate-300 cursor-pointer shadow-2xs"
            >
              {statuses.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            {/* Refresh Button */}
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isTableLoading}
              className="bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 hover:text-slate-900 text-xs font-semibold px-3 py-2 rounded-lg flex items-center gap-1.5 transition-all shadow-2xs hover:shadow-xs active:scale-95 cursor-pointer disabled:opacity-60"
              title="Refresh Data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isTableLoading ? 'animate-spin text-primary' : 'text-slate-500'}`} />
              <span className="hidden sm:inline">{isTableLoading ? 'Refreshing...' : 'Refresh'}</span>
            </button>

            {/* Manage Subscription Plans */}
            {/* <Link
              href="/admin/driver-subscription-plans"
              className="bg-primary hover:bg-primary-hover text-white text-xs font-bold px-3.5 py-2 rounded-lg flex items-center gap-1.5 shadow-xs transition-all w-full sm:w-auto justify-center cursor-pointer"
            >
              <Award className="w-4 h-4 text-gold-300" />
              <span>Subscription Plans</span>
            </Link> */}
          </div>
        }
      />
    </div>
  );
}


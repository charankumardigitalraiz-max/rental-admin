'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import DataTable, { Column } from '@/components/ui/DataTable';
import MetricCard, { MetricCardProps } from '@/components/ui/MetricCard';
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
      className: 'w-px whitespace-nowrap',
      render: (sub) => {
        const profileId = sub.driverMongoId || (sub as any).driverMongoId || sub.id;
        return (
          <Link
            href={`/admin/drivers/${profileId}`}
            className="font-mono font-bold text-slate-900 hover:text-emerald-700 hover:underline text-xs inline-block whitespace-nowrap transition-colors"
          >
            {sub.driverId || '--'}
          </Link>
        );
      },
    },
    {
      key: 'driverName',
      header: 'Driver',
      className: 'whitespace-nowrap',
      render: (sub) => {
        const profileId = sub.driverMongoId || (sub as any).driverMongoId || sub.id;
        return (
          <div className="flex items-center gap-2.5">
            <img
              src={
                sub.driverAvatar ||
                'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80'
              }
              alt={sub.driverName}
              className="w-8 h-8 rounded-full object-cover shrink-0 border border-slate-200"
            />
            <div>
              <Link
                href={`/admin/drivers/${profileId}`}
                className="font-bold text-slate-900 hover:text-emerald-700 hover:underline block text-xs leading-tight transition-colors"
              >
                {sub.driverName}
              </Link>
              {(sub as any).driverPhone ? (
                <a
                  href={`tel:${(sub as any).driverPhone}`}
                  className="text-[11px] text-slate-500 hover:text-emerald-700 hover:underline flex items-center gap-1 mt-0.5 transition-colors"
                >
                  <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                  <span>{(sub as any).driverPhone}</span>
                </a>
              ) : (
                <span className="text-[11px] text-slate-400 block mt-0.5">No phone</span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: 'planName',
      header: 'Subscription Plan',
      className: 'w-px whitespace-nowrap',
      render: (sub) => (
        <div className="whitespace-nowrap">
          <span className="font-bold text-slate-900 flex items-center gap-1 text-xs">
            <Award className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            {sub.planName}
          </span>
          {(sub as any).transactionId && (
            <span className="text-[10.5px] text-slate-400 font-mono block mt-0.5">
              {(sub as any).transactionId}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'startDate',
      header: 'Start Date',
      className: 'w-px whitespace-nowrap',
      render: (sub) => (
        <span className="text-slate-700 font-medium text-xs whitespace-nowrap">
          {sub.startDate || '--'}
        </span>
      ),
    },
    {
      key: 'expiryDate',
      header: 'Expiry Date',
      className: 'w-px whitespace-nowrap',
      render: (sub) => {
        const isExpiringSoon = sub.subscriptionStatus === 'Expiring Soon';
        const isExpired = sub.subscriptionStatus === 'Expired';
        return (
          <div className="whitespace-nowrap">
            <span className="font-semibold text-slate-800 text-xs block">{sub.expiryDate || '--'}</span>
            {isExpiringSoon && (
              <span className="text-[10.5px] font-semibold text-amber-600 flex items-center gap-1 mt-0.5">
                <Clock className="w-3 h-3 shrink-0" /> Renew soon
              </span>
            )}
            {isExpired && (
              <span className="text-[10.5px] font-semibold text-rose-600 flex items-center gap-1 mt-0.5">
                <AlertCircle className="w-3 h-3 shrink-0" /> Expired
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'amount',
      header: 'Pass Fee',
      className: 'w-px whitespace-nowrap',
      render: (sub) => (
        <span className="font-bold text-slate-900 text-xs whitespace-nowrap">
          ₹{(sub.amount || 0).toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      key: 'paymentStatus',
      header: 'Payment',
      align: 'center',
      className: 'w-px whitespace-nowrap',
      render: (sub) => (
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold whitespace-nowrap border ${sub.paymentStatus === 'Successful'
            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
            : sub.paymentStatus === 'Pending'
              ? 'bg-amber-50 text-amber-700 border-amber-200'
              : 'bg-rose-50 text-rose-700 border-rose-200'
            }`}
        >
          {sub.paymentStatus}
        </span>
      ),
    },
    {
      key: 'subscriptionStatus',
      header: 'Pass Status',
      align: 'center',
      className: 'w-px whitespace-nowrap',
      render: (sub) => (
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold whitespace-nowrap border ${sub.subscriptionStatus === 'Active'
            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
            : sub.subscriptionStatus === 'Expiring Soon'
              ? 'bg-amber-50 text-amber-700 border-amber-200'
              : sub.subscriptionStatus === 'Expired'
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : sub.subscriptionStatus === 'Suspended'
                  ? 'bg-purple-50 text-purple-700 border-purple-200'
                  : 'bg-slate-100 text-slate-700 border-slate-200'
            }`}
        >
          {sub.subscriptionStatus}
        </span>
      ),
    },
    {
      key: 'tripActivity',
      header: 'Trip Activity',
      className: 'w-px whitespace-nowrap',
      render: (sub) => (
        <div className="whitespace-nowrap">
          <div className="font-bold text-slate-800 text-xs">
            {sub.completedBookings || 0} Completed
          </div>
          <div className="text-[11px] text-slate-500">
            {sub.bookingsReceived || 0} Requests Received
          </div>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'center',
      className: 'w-px whitespace-nowrap',
      render: (sub) => {
        const profileId = sub.driverMongoId || (sub as any).driverMongoId || sub.id;
        return (
          <div className="flex justify-center">
            <Link
              href={`/admin/drivers/${profileId}`}
              className="p-1.5 bg-indigo-50 hover:bg-indigo-600 text-indigo-600 hover:text-white rounded-md border border-indigo-200 hover:border-indigo-600 transition-all inline-flex items-center justify-center shadow-2xs active:scale-95 cursor-pointer"
              title="View Driver Profile"
            >
              <Eye className="w-4 h-4" />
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
      accentColor: 'emerald',
      valueColor: 'text-slate-900',
      active: statusFilter === 'All',
      onClick: () => handleStatusFilterChange('All'),
    },
    {
      label: 'Active Passes',
      value: activePasses,
      icon: CheckCircle2,
      accentColor: 'emerald',
      valueColor: 'text-emerald-700',
      active: statusFilter === 'Active',
      onClick: () => handleStatusFilterChange('Active'),
    },
    {
      label: 'Expiring Soon',
      value: expiringSoonPasses,
      icon: Clock,
      accentColor: 'amber',
      valueColor: 'text-amber-700',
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


'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSubscriptionPaymentStore } from '@/store/useSubscriptionPaymentStore';
import { useToast } from '@/context/ToastContext';
import DataTable, { Column } from '@/components/ui/DataTable';
import MetricCard, { MetricCardProps } from '@/components/ui/MetricCard';
import { SubscriptionPayment } from '@/types';
import {
  CreditCard,
  Award,
  CheckCircle2,
  Clock,
  Eye,
  Filter,
  RefreshCw,
  SlidersHorizontal,
  Zap,
} from 'lucide-react';

export default function SubscriptionPaymentsView() {
  const { toast } = useToast();
  const {
    subscriptionPayments,
    stats,
    pagination,
    isLoading,
    statusFilter,
    setStatusFilter,
    fetchSubscriptionPayments,
  } = useSubscriptionPaymentStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Debounce search input (350ms)
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 350);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Load/re-fetch subscription payments dynamically
  useEffect(() => {
    fetchSubscriptionPayments({
      page: 1,
      limit: pagination?.limit || 8,
      search: debouncedSearch.trim(),
      status: statusFilter,
    });
  }, [debouncedSearch, statusFilter, fetchSubscriptionPayments]);

  const handleStatusFilterChange = (val: string) => {
    setStatusFilter(val);
  };

  const handleRefresh = async () => {
    const res = await fetchSubscriptionPayments(
      {
        page: 1,
        limit: pagination?.limit || 8,
        search: debouncedSearch.trim(),
        status: statusFilter,
      },
      false
    );
    if (res.success) {
      toast.success('Payments Refreshed', 'Latest subscription payments loaded.');
    } else {
      toast.error('Refresh Failed', res.error || 'Failed to refresh records.');
    }
  };

  // Stat metrics with fallback to local calculations
  const totalPassRevenue =
    stats?.totalPassRevenue ??
    subscriptionPayments
      .filter((sp) => sp.status === 'Successful')
      .reduce((acc, curr) => acc + (curr.amount || 0), 0);

  const completedCount =
    stats?.completedCount ??
    subscriptionPayments.filter((sp) => sp.status === 'Successful').length;

  const pendingCount =
    stats?.pendingCount ??
    subscriptionPayments.filter((sp) => sp.status === 'Pending').length;

  const activePlanName = stats?.activePlanName || 'Driver Monthly Pass';
  const activePlanPrice = stats?.activePlanPrice || 999;

  const getStatusBadge = (status: SubscriptionPayment['status']) => {
    switch (status) {
      case 'Successful':
        return 'bg-[#10b981]/10 text-[#10b981]';
      case 'Pending':
        return 'bg-[#f59e0b]/10 text-[#f59e0b]';
      case 'Failed':
        return 'bg-[#ef4444]/10 text-[#ef4444]';
      case 'Refunded':
        return 'bg-[#8b5cf6]/10 text-[#8b5cf6]';
      default:
        return 'bg-[#f3f4f6] text-[#374151]';
    }
  };

  const columns: Column<SubscriptionPayment>[] = [
    {
      key: 'transactionId',
      header: 'Transaction ID',
      className: 'min-w-[140px] whitespace-nowrap',
      render: (sp) => (
        <Link
          href={`/admin/transactions/${sp.id || (sp as any)._id || sp.transactionId}`}
          className="font-semibold text-[#111827] hover:text-[#6366f1] transition-colors whitespace-nowrap"
        >
          {sp.transactionId}
        </Link>
      ),
    },
    {
      key: 'driverName',
      header: 'Driver',
      className: 'min-w-[160px] whitespace-nowrap',
      render: (sp) => {
        const profileId = sp.driverId;
        return profileId ? (
          <Link
            href={`/admin/drivers/${profileId}`}
            className="font-medium text-[#111827] hover:text-[#6366f1] transition-colors"
          >
            {sp.driverName}
          </Link>
        ) : (
          <span className="font-medium text-[#111827]">{sp.driverName}</span>
        );
      },
    },
    {
      key: 'planName',
      header: 'Plan',
      className: 'min-w-[150px] whitespace-nowrap',
      render: (sp) => (
        <span className="inline-flex items-center rounded-full bg-[#6366f1]/10 px-2.5 py-0.5 text-xs font-medium text-[#6366f1] whitespace-nowrap">
          {sp.planName}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      className: 'min-w-[100px] whitespace-nowrap',
      render: (sp) => (
        <span className="font-semibold text-[#111827] tabular-nums whitespace-nowrap">
          ₹{(sp.amount || 0).toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      key: 'paymentMethod',
      header: 'Method',
      className: 'min-w-[100px] whitespace-nowrap',
      render: (sp) => (
        <span className="text-sm text-[#374151] whitespace-nowrap">
          {sp.paymentMethod || 'UPI'}
        </span>
      ),
    },
    {
      key: 'paymentDate',
      header: 'Date',
      className: 'min-w-[140px] whitespace-nowrap',
      render: (sp) => (
        <span className="text-xs text-[#6b7280] whitespace-nowrap">
          {sp.paymentDate || '--'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      className: 'min-w-[115px] whitespace-nowrap',
      render: (sp) => (
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${getStatusBadge(
            sp.status
          )}`}
        >
          {sp.status}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      className: 'whitespace-nowrap',
      render: (sp) => (
        <div className="flex justify-end">
          <Link
            href={`/admin/transactions/${sp.id || (sp as any)._id || sp.transactionId}`}
            className="flex h-8 w-8 items-center justify-center rounded-md bg-[#023526]/10 text-[#023526] transition-colors hover:bg-[#023526]/20 cursor-pointer"
            title="View Transaction Details"
            aria-label="View transaction"
          >
            <Eye className="h-4 w-4" />
          </Link>
        </div>
      ),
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
      label: 'Completed Passes',
      value: completedCount,
      icon: CheckCircle2,
      accentColor: 'emerald',
      valueColor: 'text-[#111827]',
      active: statusFilter === 'Successful',
      onClick: () => handleStatusFilterChange(statusFilter === 'Successful' ? 'All' : 'Successful'),
    },
    {
      label: 'Pending Clearance',
      value: pendingCount,
      icon: Clock,
      accentColor: 'amber',
      valueColor: 'text-[#111827]',
      active: statusFilter === 'Pending',
      onClick: () => handleStatusFilterChange(statusFilter === 'Pending' ? 'All' : 'Pending'),
    },
    {
      label: activePlanName,
      value: `₹${activePlanPrice.toLocaleString('en-IN')}`,
      icon: CreditCard,
      accentColor: 'blue',
      valueColor: 'text-[#111827]',
    },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Global MetricCards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <MetricCard key={card.label} {...card} />
        ))}
      </div>

      {/* Subscription Payments DataTable */}
      <DataTable<SubscriptionPayment>
        columns={columns}
        data={subscriptionPayments}
        keyExtractor={(sp) => sp.id || (sp as any)._id || sp.transactionId || String(Math.random())}
        pageSize={pagination?.limit || 8}
        pageSizeOptions={[5, 8, 15, 30, 50]}
        isLoading={isLoading}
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
                fetchSubscriptionPayments({
                  page: newPage,
                  limit: pagination.limit,
                  search: debouncedSearch.trim(),
                  status: statusFilter,
                }),
              onPageSizeChange: (newLimit) =>
                fetchSubscriptionPayments({
                  page: 1,
                  limit: newLimit,
                  search: debouncedSearch.trim(),
                  status: statusFilter,
                }),
            }
            : undefined
        }
        searchPlaceholder="Search transaction ID, driver name, plan, method..."
        emptyMessage="No subscription payment records match the selected criteria."
        headerActions={
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Status Filter */}
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Filter className="w-3.5 h-3.5" /> Status:
            </div>
            <select
              value={statusFilter}
              onChange={(e) => handleStatusFilterChange(e.target.value)}
              className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 font-medium text-slate-800 focus:outline-none focus:border-slate-300 shadow-2xs cursor-pointer"
            >
              <option value="All">All Statuses</option>
              <option value="Successful">Successful</option>
              <option value="Pending">Pending</option>
              <option value="Failed">Failed</option>
            </select>

            {/* Refresh Button */}
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isLoading}
              className="bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-xs font-semibold px-3 py-2 rounded-lg flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer disabled:opacity-50"
              title="Refresh Data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-primary' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            {/* Configure Subscription Rates Shortcut */}
            {/* <Link
              href="/admin/driver-subscription-plans"
              className="text-xs font-bold text-primary hover:text-primary-dark flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary-light hover:bg-primary/10 border border-primary/20 transition-all cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Configure Plans</span>
            </Link> */}
          </div>
        }
      />
    </div>
  );
}

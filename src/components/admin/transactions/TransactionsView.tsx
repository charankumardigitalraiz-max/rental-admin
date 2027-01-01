'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRentalStore } from '@/store/useRentalStore';
import { useTransactionStore } from '@/store/useTransactionStore';
import { useToast } from '@/context/ToastContext';
import DataTable, { Column } from '@/components/ui/DataTable';
import MetricCard, { MetricCardProps } from '@/components/ui/MetricCard';
import { Transaction } from '@/types';
import {
  Receipt,
  CheckCircle2,
  DollarSign,
  TrendingUp,
  CreditCard,
  Eye,
  Filter,
  RefreshCw,
  Clock,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';

export default function TransactionsView() {
  const { customers } = useRentalStore();
  const { toast } = useToast();
  const {
    transactions,
    stats,
    pagination,
    isLoading,
    serviceFilter,
    statusFilter,
    setServiceFilter,
    setStatusFilter,
    fetchTransactions,
  } = useTransactionStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Debounce search input (350ms) to ensure smooth live typing and prevent backend overloading
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 350);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Load/re-fetch transactions dynamically whenever search, category, or status changes
  useEffect(() => {
    fetchTransactions({
      page: 1,
      limit: pagination?.limit || 8,
      search: debouncedSearch.trim(),
      serviceType: serviceFilter,
      status: statusFilter,
    });
  }, [debouncedSearch, serviceFilter, statusFilter, fetchTransactions]);

  // Handle service filter change
  const handleServiceFilterChange = (val: string) => {
    setServiceFilter(val);
  };

  // Handle status filter change
  const handleStatusFilterChange = (val: string) => {
    setStatusFilter(val);
  };

  // Manual refresh
  const handleRefresh = async () => {
    const res = await fetchTransactions(
      {
        page: 1,
        limit: pagination?.limit || 8,
        search: debouncedSearch.trim() || undefined,
        serviceType: serviceFilter,
        status: statusFilter,
      },
      false
    );
    if (res.success) {
      toast.success('Transactions Refreshed', 'Latest financial logs loaded.');
    } else {
      toast.error('Refresh Failed', res.error || 'Failed to refresh transactions.');
    }
  };

  // Stats calculation (from API stats or fallback to current list)
  const totalRevenue =
    stats?.totalRevenue ??
    transactions.filter((t) => t.status === 'Success').reduce((acc, curr) => acc + curr.amount, 0);

  const totalCommission =
    stats?.totalCommission ??
    transactions
      .filter((t) => t.status === 'Success')
      .reduce((acc, curr) => acc + curr.platformCommission, 0);

  const totalPayout =
    stats?.totalPayout ??
    transactions.filter((t) => t.status === 'Success').reduce((acc, curr) => acc + curr.payoutAmount, 0);

  const totalCount = stats?.totalCount ?? (pagination?.total || transactions.length);
  const successCount =
    stats?.successCount ?? transactions.filter((t) => t.status === 'Success').length;
  const successRate =
    stats?.successRate ?? (totalCount > 0 ? Math.round((successCount / totalCount) * 100) : 100);

  const getServiceBadgeStyle = (serviceType: string) => {
    switch (serviceType) {
      case 'Driver Local':
        return 'bg-[#6366f1]/10 text-[#6366f1]';
      case 'Driver Outstation':
        return 'bg-[#3b82f6]/10 text-[#3b82f6]';
      case 'Valet Staff':
        return 'bg-[#f59e0b]/10 text-[#f59e0b]';
      case 'Subscription':
      case 'Driver Subscription':
        return 'bg-[#8b5cf6]/10 text-[#8b5cf6]';
      default:
        return 'bg-[#f3f4f6] text-[#374151]';
    }
  };

  const getStatusBadge = (status: Transaction['status']) => {
    switch (status) {
      case 'Success':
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

  const columns: Column<Transaction>[] = [
    {
      key: 'transactionId',
      header: 'Transaction ID',
      className: 'min-w-[140px] whitespace-nowrap',
      render: (t) => (
        <Link
          href={`/admin/transactions/${t.id || (t as any)._id}`}
          className="font-semibold text-[#111827] hover:text-[#6366f1] transition-colors whitespace-nowrap"
        >
          {t.transactionId}
        </Link>
      ),
    },
    {
      key: 'serviceType',
      header: 'Service',
      className: 'min-w-[130px] whitespace-nowrap',
      render: (t) => (
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${getServiceBadgeStyle(
            t.serviceType
          )}`}
        >
          {t.serviceType}
        </span>
      ),
    },
    {
      key: 'customerOrDriverName',
      header: 'Customer / Driver',
      className: 'min-w-[160px] whitespace-nowrap',
      render: (t) => {
        const matchedCust = customers.find(
          (c) =>
            c.name?.toLowerCase() === t.customerOrDriverName?.toLowerCase() ||
            c.id === (t as any).customerId
        );
        return matchedCust ? (
          <Link
            href={`/admin/customers/${matchedCust.id}`}
            className="font-medium text-[#111827] hover:text-[#6366f1] transition-colors"
          >
            {t.customerOrDriverName}
          </Link>
        ) : (
          <span className="font-medium text-[#111827]">{t.customerOrDriverName}</span>
        );
      },
    },
    {
      key: 'method',
      header: 'Method',
      className: 'min-w-[100px] whitespace-nowrap',
      render: (t) => <span className="text-sm text-[#374151] whitespace-nowrap">{t.method || 'Online'}</span>,
    },
    {
      key: 'date',
      header: 'Date',
      className: 'min-w-[130px] whitespace-nowrap',
      render: (t) => (
        <span className="text-xs text-[#6b7280] whitespace-nowrap">{t.date || (t as any).paymentDate || '--'}</span>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      className: 'min-w-[110px] whitespace-nowrap',
      render: (t) => (
        <span className="font-semibold text-[#111827] tabular-nums whitespace-nowrap">
          ₹{(t.amount || 0).toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      key: 'platformCommission',
      header: 'Commission / Payout',
      align: 'right',
      className: 'min-w-[140px] whitespace-nowrap',
      render: (t) => (
        <div className="text-right whitespace-nowrap">
          <p className="font-medium text-[#6366f1] text-xs tabular-nums">
            +₹{(t.platformCommission || 0).toLocaleString('en-IN')} comm
          </p>
          <p className="text-[#6b7280] text-xs tabular-nums">
            Payout: ₹{(t.payoutAmount || 0).toLocaleString('en-IN')}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      className: 'min-w-[105px] whitespace-nowrap',
      render: (t) => (
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${getStatusBadge(t.status)}`}
        >
          {t.status}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      className: 'whitespace-nowrap',
      render: (t) => (
        <div className="flex justify-end">
          <Link
            href={`/admin/transactions/${t.id || (t as any)._id}`}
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
      label: 'Total Volume Processed',
      value: `₹${totalRevenue.toLocaleString('en-IN')}`,
      icon: TrendingUp,
      accentColor: 'indigo',
      valueColor: 'text-[#111827]',
      active: statusFilter === 'All',
      onClick: () => handleStatusFilterChange('All'),
    },
    {
      label: 'Platform Net Commission',
      value: `₹${totalCommission.toLocaleString('en-IN')}`,
      icon: Receipt,
      accentColor: 'indigo',
      valueColor: 'text-[#111827]',
    },
    {
      label: 'Driver & Valet Payouts',
      value: `₹${totalPayout.toLocaleString('en-IN')}`,
      icon: CreditCard,
      accentColor: 'blue',
      valueColor: 'text-[#111827]',
    },
    {
      label: 'Success Verification',
      value: successCount,
      icon: CheckCircle2,
      accentColor: 'emerald',
      valueColor: 'text-[#111827]',
      active: statusFilter === 'Success',
      onClick: () => handleStatusFilterChange('Success'),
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

      {/* Transactions DataTable */}
      <DataTable<Transaction>
        columns={columns}
        data={transactions}
        keyExtractor={(t) => t.id || (t as any)._id || t.transactionId || String(Math.random())}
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
                fetchTransactions({
                  page: newPage,
                  limit: pagination.limit,
                  search: debouncedSearch.trim(),
                  serviceType: serviceFilter,
                  status: statusFilter,
                }),
              onPageSizeChange: (newLimit) =>
                fetchTransactions({
                  page: 1,
                  limit: newLimit,
                  search: debouncedSearch.trim(),
                  serviceType: serviceFilter,
                  status: statusFilter,
                }),
            }
            : undefined
        }
        searchPlaceholder="Search transaction ID, customer/driver name, payment method, service..."
        emptyMessage="No payment transactions match the selected criteria."
        headerActions={
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Category Filter */}
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Filter className="w-3.5 h-3.5" /> Category:
            </div>
            <select
              value={serviceFilter}
              onChange={(e) => handleServiceFilterChange(e.target.value)}
              className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 font-medium text-slate-800 focus:outline-none focus:border-slate-300 shadow-2xs cursor-pointer"
            >
              <option value="All">All Services</option>
              <option value="Driver Local">Driver Local</option>
              <option value="Driver Outstation">Driver Outstation</option>
              <option value="Valet Staff">Valet Staff</option>
              <option value="Subscription">Subscription</option>
            </select>

            {/* Status Filter */}
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 ml-1">
              Status:
            </div>
            <select
              value={statusFilter}
              onChange={(e) => handleStatusFilterChange(e.target.value)}
              className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 font-medium text-slate-800 focus:outline-none focus:border-slate-300 shadow-2xs cursor-pointer"
            >
              <option value="All">All Statuses</option>
              <option value="Success">Success</option>
              <option value="Pending">Pending</option>
              <option value="Failed">Failed</option>
              <option value="Refunded">Refunded</option>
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
          </div>
        }
      />
    </div>
  );
}


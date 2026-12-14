'use client';

import React, { useState, useEffect } from 'react';
import { useCustomerStore } from '@/store/useCustomerStore';
import { Eye, UserX, UserCheck, Users, UserPlus, RefreshCw, Filter, Phone, Mail } from 'lucide-react';
import Link from 'next/link';
import DataTable, { Column } from '@/components/ui/DataTable';
import MetricCard, { MetricCardProps } from '@/components/ui/MetricCard';
import Modal from '@/components/ui/Modal';
import { Customer } from '@/types';
import { useToast } from '@/context/ToastContext';

export default function CustomersView() {
  const { toast } = useToast();
  const {
    customers,
    isLoading,
    error,
    counts,
    pagination,
    fetchCustomers,
    toggleCustomerStatus,
  } = useCustomerStore();

  const [statusConfirmCustomer, setStatusConfirmCustomer] = useState<Customer | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'true' | 'false'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const PAGE_LIMIT = 10;

  // Debounce search query to prevent excessive backend queries (300ms)
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Dynamic server fetch — runs on mount and whenever page, filter, or search changes
  useEffect(() => {
    fetchCustomers({
      page: currentPage,
      limit: PAGE_LIMIT,
      search: debouncedSearch.trim() || undefined,
      ...(statusFilter !== 'all' ? { status: statusFilter } : {}),
    });
  }, [currentPage, statusFilter, debouncedSearch, fetchCustomers]);

  const handleStatusFilter = (val: 'all' | 'true' | 'false') => {
    setStatusFilter(val);
    setCurrentPage(1);
  };

  // Stats from API response counts
  const totalCustomers = counts?.total ?? customers.length;
  const activeCustomersCount = counts?.active ?? customers.filter((c) => c.status === 'Active').length;
  const inactiveCustomersCount = counts?.inactive ?? customers.filter((c) => c.status !== 'Active').length;
  const newThisMonth = counts?.newThisMonth ?? 0;

  const columns: Column<Customer>[] = [
    {
      key: 'id',
      header: 'Customer ID',
      className: 'w-px whitespace-nowrap',
      render: (c) => (
        <Link
          href={`/admin/customers/${c.mongoId || c.id}`}
          className="font-mono font-bold text-slate-900 hover:text-emerald-700 hover:underline text-[13px] inline-block whitespace-nowrap transition-colors"
        >
          {c.custId || c.id}
        </Link>
      ),
    },
    {
      key: 'name',
      header: 'Customer',
      className: 'whitespace-nowrap',
      render: (c) => (
        <div className="flex items-center gap-2.5">
          <img
            src={c.avatar}
            alt={c.name}
            className="w-9 h-9 rounded-full object-cover shrink-0 ring-2 ring-slate-200"
          />
          <div>
            <Link
              href={`/admin/customers/${c.mongoId || c.id}`}
              className="font-bold text-slate-900 hover:text-emerald-700 hover:underline block text-[13px] leading-tight transition-colors"
            >
              {c.name}
            </Link>
            {c.phone ? (
              <a
                href={`tel:${c.phone}`}
                className="text-xs text-slate-800 hover:text-emerald-700 hover:underline font-semibold flex items-center gap-1 mt-0.5 transition-colors"
              >
                <Phone className="w-3 h-3 text-slate-600 shrink-0" />
                <span>{c.phone}</span>
              </a>
            ) : (
              <span className="text-xs text-slate-500 font-medium block mt-0.5">No phone</span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'email',
      header: 'Email Address',
      className: 'whitespace-nowrap',
      render: (c) =>
        c.email ? (
          <a
            href={`mailto:${c.email}`}
            className="text-[13px] text-slate-700 hover:text-emerald-700 hover:underline font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <Mail className="w-3.5 h-3.5 text-slate-600 shrink-0" />
            <span>{c.email}</span>
          </a>
        ) : (
          <span className="text-xs text-slate-500 font-medium">—</span>
        ),
    },
    {
      key: 'joinedDate',
      header: 'Joined On',
      className: 'w-px whitespace-nowrap',
      render: (c) => (
        <span className="text-slate-900 text-xs font-semibold whitespace-nowrap">
          {c.joinedDate || 'N/A'}
        </span>
      ),
    },
    {
      key: 'address',
      header: 'Address',
      render: (c) => (
        <span className="text-slate-800 text-xs font-semibold max-w-[200px] truncate block" title={c.address}>
          {c.address || '—'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      className: 'w-px whitespace-nowrap',
      render: (c) => (
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border whitespace-nowrap ${c.status === 'Active'
            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
            : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}
        >
          {c.status}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'center',
      className: 'w-px whitespace-nowrap',
      render: (c) => (
        <div className="flex items-center justify-center gap-1.5 whitespace-nowrap">
          <Link
            href={`/admin/customers/${c.mongoId || c.id}`}
            className="p-1.5 bg-indigo-50 hover:bg-indigo-600 text-indigo-600 hover:text-white rounded-md border border-indigo-200 hover:border-indigo-600 transition-all inline-flex items-center justify-center shadow-2xs active:scale-95 cursor-pointer"
            title="View Customer Profile and History"
          >
            <Eye className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={() => setStatusConfirmCustomer(c)}
            className={`px-2.5 py-1 text-[11px] font-bold rounded-md text-white shadow-2xs transition-all cursor-pointer active:scale-95 ${c.status === 'Active'
              ? 'bg-rose-600 hover:bg-rose-700'
              : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
          >
            {c.status === 'Active' ? 'Suspend' : 'Activate'}
          </button>
        </div>
      ),
    },
  ];

  const statCards: MetricCardProps[] = [
    {
      label: 'Total Customers',
      value: totalCustomers,
      icon: Users,
      accentColor: 'emerald',
      valueColor: 'text-slate-900',
      active: statusFilter === 'all',
      onClick: () => handleStatusFilter('all'),
    },
    {
      label: 'Active Accounts',
      value: activeCustomersCount,
      icon: UserCheck,
      accentColor: 'emerald',
      valueColor: 'text-emerald-700',
      active: statusFilter === 'true',
      onClick: () => handleStatusFilter('true'),
    },
    {
      label: 'Suspended Accounts',
      value: inactiveCustomersCount,
      icon: UserX,
      accentColor: 'rose',
      valueColor: 'text-rose-700',
      active: statusFilter === 'false',
      onClick: () => handleStatusFilter('false'),
    },
    {
      label: 'New This Month',
      value: newThisMonth,
      icon: UserPlus,
      accentColor: 'sky',
      valueColor: 'text-sky-700',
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

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs font-semibold">
          {error}
        </div>
      )}

      <DataTable
        columns={columns}
        data={customers}
        keyExtractor={(c) => c.id}
        isLoading={isLoading}
        searchPlaceholder="Search customer name, phone, email, customer ID..."
        serverSearch={true}
        searchValue={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          setCurrentPage(1);
        }}
        emptyMessage="No customer records found matching your search."
        serverPagination={{
          currentPage,
          totalPages: pagination?.totalPages ?? 1,
          totalItems: pagination?.total ?? customers.length,
          onPageChange: (page) => setCurrentPage(page),
        }}
        headerActions={
          <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full sm:w-auto">
            <button
              onClick={() => {
                setCurrentPage(1);
                fetchCustomers({
                  page: 1,
                  limit: PAGE_LIMIT,
                  search: debouncedSearch.trim() || undefined,
                  ...(statusFilter !== 'all' ? { status: statusFilter } : {}),
                });
              }}
              disabled={isLoading}
              className="p-2 border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all disabled:opacity-50 cursor-pointer"
              title="Refresh Customers"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-primary' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Filter className="w-3.5 h-3.5" /> Status:
            </div>
            <select
              value={statusFilter}
              onChange={(e) => handleStatusFilter(e.target.value as 'all' | 'true' | 'false')}
              className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 font-medium text-slate-800 focus:outline-none focus:border-slate-300 cursor-pointer shadow-2xs"
            >
              <option value="all">All Customers</option>
              <option value="true">Active Only</option>
              <option value="false">Suspended Only</option>
            </select>
          </div>
        }
      />

      {statusConfirmCustomer && (
        <Modal
          isOpen={!!statusConfirmCustomer}
          onClose={() => setStatusConfirmCustomer(null)}
          title={
            statusConfirmCustomer.status === 'Active'
              ? 'Confirm Customer Suspension'
              : 'Confirm Customer Activation'
          }
          subtitle="Account Status Management"
          icon={statusConfirmCustomer.status === 'Active' ? UserX : UserCheck}
          maxWidth="md"
          footer={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStatusConfirmCustomer(null)}
                className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 font-bold hover:bg-slate-50 transition-colors text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const c = statusConfirmCustomer;
                  await toggleCustomerStatus(c.id);
                  const nextStatus = c.status === 'Active' ? 'Suspended' : 'Active';
                  if (nextStatus === 'Active') {
                    toast.success('Customer Activated', `Account for ${c.name} is now active.`);
                  } else {
                    toast.warning('Customer Suspended', `Account for ${c.name} has been suspended.`);
                  }
                  setStatusConfirmCustomer(null);
                }}
                className={`px-4 py-2 text-white font-bold rounded-lg text-xs shadow-xs transition-colors ${statusConfirmCustomer.status === 'Active'
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
              >
                {statusConfirmCustomer.status === 'Active' ? 'Proceed with Suspension' : 'Proceed with Activation'}
              </button>
            </div>
          }
        >
          <div className="space-y-3 text-xs">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-3">
              <img
                src={statusConfirmCustomer.avatar}
                alt={statusConfirmCustomer.name}
                className="w-10 h-10 rounded-full object-cover shrink-0 ring-2 ring-emerald-100"
              />
              <div>
                <div className="font-bold text-slate-900">{statusConfirmCustomer.name}</div>
                <div className="text-[11px] text-slate-500">
                  {statusConfirmCustomer.email} {statusConfirmCustomer.phone || 'N/A'}
                </div>
              </div>
            </div>
            <p className="text-slate-600 leading-relaxed">
              {statusConfirmCustomer.status === 'Active'
                ? `Are you sure you want to suspend the account for ${statusConfirmCustomer.name}? The customer will not be able to place new bookings while suspended.`
                : `Are you sure you want to activate the account for ${statusConfirmCustomer.name}? The customer will be restored to active status.`}
            </p>
          </div>
        </Modal>
      )}
    </div>
  );
}

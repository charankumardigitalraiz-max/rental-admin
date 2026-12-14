'use client';

import React, { useState } from 'react';
import { useRentalStore } from '@/store/useRentalStore';
import DataTable, { Column } from '@/components/ui/DataTable';
import MetricCard, { MetricCardProps } from '@/components/ui/MetricCard';
import {
  CreditCard,
  Check,
  Clock,
  TrendingUp,
  Phone,
} from 'lucide-react';
import { DriverPayoutRecord } from '@/types';

export default function DriverPayoutsView() {
  const { driverPayouts, damageClaims, updatePayoutStatus } = useRentalStore();
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [roleFilter, setRoleFilter] = useState<string>('All');

  const filteredPayouts = driverPayouts.filter((payout) => {
    const matchesStatus = statusFilter === 'All' || payout.status === statusFilter;
    const matchesRole = roleFilter === 'All' || payout.role === roleFilter;
    return matchesStatus && matchesRole;
  });

  const totalPayoutVolume = driverPayouts.reduce((sum, p) => sum + p.netPayout, 0);
  const pendingPayoutVolume = driverPayouts
    .filter((p) => p.status === 'Pending Approval')
    .reduce((sum, p) => sum + p.netPayout, 0);
  const completedCount = driverPayouts.filter((p) => p.status === 'Completed').length;

  const columns: Column<DriverPayoutRecord>[] = [
    {
      key: 'payoutNumber',
      header: 'Payout ID',
      className: 'w-px whitespace-nowrap',
      render: (p) => {
        const hasClaimHold = damageClaims?.some((c) => c.driverName === p.driverOrStaffName && c.payoutHoldStatus);
        return (
          <div className="whitespace-nowrap">
            <span className="font-bold text-slate-900 font-mono text-[13px]">{p.payoutNumber}</span>
            {hasClaimHold && (
              <span className="block text-[10px] font-bold text-rose-700 uppercase bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded mt-0.5 w-fit">
                Claim Hold Active
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'driverOrStaffName',
      header: 'Beneficiary',
      className: 'whitespace-nowrap',
      render: (p) => (
        <div className="flex items-center gap-2.5">
          <img
            src={p.driverOrStaffAvatar}
            alt={p.driverOrStaffName}
            className="w-9 h-9 rounded-full object-cover ring-2 ring-slate-200 shrink-0"
          />
          <div>
            <p className="font-bold text-slate-900 text-[13px] leading-tight">{p.driverOrStaffName}</p>
            <div className="flex items-center gap-1.5 text-xs text-slate-700 font-medium mt-0.5">
              <span>{p.role}</span>
              {p.driverOrStaffPhone && (
                <>
                  <span className="text-slate-400">•</span>
                  <a
                    href={`tel:${p.driverOrStaffPhone}`}
                    className="inline-flex items-center gap-1 hover:text-emerald-700 hover:underline font-semibold transition-colors"
                  >
                    <Phone className="w-3 h-3 text-slate-500 shrink-0" />
                    <span>{p.driverOrStaffPhone}</span>
                  </a>
                </>
              )}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'period',
      header: 'Settlement Period',
      className: 'whitespace-nowrap',
      render: (p) => (
        <div className="whitespace-nowrap">
          <p className="font-bold text-slate-900 text-xs">{p.period}</p>
          <p className="text-[11px] text-slate-600 font-medium mt-0.5">{p.totalTripsOrEvents} trips/events</p>
        </div>
      ),
    },
    {
      key: 'grossAmount',
      header: 'Gross Revenue',
      align: 'right',
      className: 'w-px whitespace-nowrap',
      render: (p) => <span className="font-bold text-slate-900 text-[13px]">₹{p.grossAmount.toLocaleString('en-IN')}</span>,
    },
    {
      key: 'platformCommission',
      header: 'Deductions',
      align: 'right',
      className: 'w-px whitespace-nowrap',
      render: (p) => (
        <div className="text-right whitespace-nowrap">
          <p className="text-rose-700 font-semibold text-xs">-₹{p.platformCommission.toLocaleString('en-IN')} (Comm)</p>
          <p className="text-[11px] text-slate-600 font-medium">-₹{p.taxDeducted.toLocaleString('en-IN')} (TDS)</p>
        </div>
      ),
    },
    {
      key: 'netPayout',
      header: 'Net Payout',
      align: 'right',
      className: 'w-px whitespace-nowrap',
      render: (p) => <span className="font-bold text-emerald-700 text-[13px]">₹{p.netPayout.toLocaleString('en-IN')}</span>,
    },
    {
      key: 'bankAccount',
      header: 'Bank Account',
      className: 'w-px whitespace-nowrap',
      render: (p) => <span className="text-slate-800 font-mono font-semibold text-xs whitespace-nowrap">{p.bankAccount}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      className: 'w-px whitespace-nowrap',
      render: (p) => (
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border whitespace-nowrap ${p.status === 'Completed'
            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
            : p.status === 'Pending Approval'
              ? 'bg-amber-50 text-amber-800 border-amber-200'
              : p.status === 'Processing'
                ? 'bg-sky-50 text-sky-800 border-sky-200'
                : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}
        >
          {p.status}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Action',
      align: 'right',
      className: 'w-px whitespace-nowrap',
      render: (p) => (
        <div className="whitespace-nowrap">
          {p.status === 'Pending Approval' && (
            <button
              type="button"
              onClick={() => updatePayoutStatus(p.id, 'Completed')}
              className="px-3 py-1.5 bg-[#023526] hover:bg-[#034834] text-white font-bold text-xs rounded-lg shadow-2xs transition-all flex items-center gap-1.5 ml-auto cursor-pointer active:scale-95"
            >
              <Check className="w-3.5 h-3.5" /> Approve Payout
            </button>
          )}
          {p.status === 'Completed' && (
            <span className="text-xs text-slate-600 font-medium">
              Paid on {p.processedDate}
            </span>
          )}
        </div>
      ),
    },
  ];

  const totalCommissionRetention = driverPayouts.reduce((sum, p) => sum + p.platformCommission, 0);

  const statCards: MetricCardProps[] = [
    {
      label: 'Pending Approval Volume',
      value: `₹${pendingPayoutVolume.toLocaleString('en-IN')}`,
      icon: Clock,
      accentColor: 'amber',
      valueColor: 'text-amber-700',
      active: statusFilter === 'Pending Approval',
      onClick: () => setStatusFilter(statusFilter === 'Pending Approval' ? 'All' : 'Pending Approval'),
    },
    {
      label: 'Total Payout Disbursed',
      value: `₹${totalPayoutVolume.toLocaleString('en-IN')}`,
      icon: CreditCard,
      accentColor: 'emerald',
      valueColor: 'text-emerald-700',
      active: statusFilter === 'Completed',
      onClick: () => setStatusFilter(statusFilter === 'Completed' ? 'All' : 'Completed'),
    },
    {
      label: 'Platform Commission Retention',
      value: `₹${totalCommissionRetention.toLocaleString('en-IN')}`,
      icon: TrendingUp,
      accentColor: 'slate',
      valueColor: 'text-slate-900',
      active: statusFilter === 'All',
      onClick: () => setStatusFilter('All'),
    },
  ];

  return (
    <div className="space-y-6 pb-10">
      {/* Global Stat Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {statCards.map((card) => (
          <MetricCard key={card.label} {...card} />
        ))}
      </div>

      {/* Global DataTable */}
      <DataTable<DriverPayoutRecord>
        columns={columns}
        data={filteredPayouts}
        keyExtractor={(p) => p.id}
        pageSize={6}
        searchPlaceholder="Search payout ID, driver name, bank account..."
        searchFilterKeys={['payoutNumber', 'driverOrStaffName', 'bankAccount']}
        emptyMessage="No payout settlement records match your filters."
        headerActions={
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-600">Role:</span>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 font-medium text-slate-800 focus:outline-none focus:border-slate-300 shadow-2xs cursor-pointer"
              >
                <option value="All">All Roles</option>
                <option value="Driver">Drivers</option>
                <option value="Valet Staff">Valet Staff</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-600">Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 font-medium text-slate-800 focus:outline-none focus:border-slate-300 shadow-2xs cursor-pointer"
              >
                <option value="All">All Statuses</option>
                <option value="Pending Approval">Pending Approval</option>
                <option value="Processing">Processing</option>
                <option value="Completed">Completed</option>
                <option value="Failed">Failed</option>
              </select>
            </div>
          </div>
        }
      />
    </div>
  );
}

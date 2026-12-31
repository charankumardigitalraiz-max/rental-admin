'use client';

import React, { useEffect, useState } from 'react';
import DataTable, { Column } from '@/components/ui/DataTable';
import MetricCard, { MetricCardProps } from '@/components/ui/MetricCard';
import {
  CreditCard,
  Check,
  Clock,
  TrendingUp,
  Phone,
  Eye,
  X,
} from 'lucide-react';
import { DriverPayoutRecord } from '@/types';
import { useToast } from '@/context/ToastContext';

export default function DriverPayoutsView() {
  const { toast } = useToast();
  const [driverPayouts, setDriverPayouts] = useState<DriverPayoutRecord[]>([]);
  const [selectedPayout, setSelectedPayout] = useState<any | null>(null);
  const [actionModal, setActionModal] = useState<{
    payout: any;
    type: 'Completed' | 'Rejected';
  } | null>(null);
  const [actionNote, setActionNote] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const damageClaims: any[] = [];
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [roleFilter, setRoleFilter] = useState<string>('All');

  const fetchPayouts = async () => {
    try {
      const res = await fetch('/api/admin/payouts');
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setDriverPayouts(json.data);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchPayouts();
  }, []);

  const updatePayoutStatus = async (
    id: string,
    status: string,
    extra?: { transactionId?: string; rejectionReason?: string }
  ) => {
    setIsUpdating(true);
    try {
      const res = await fetch('/api/admin/payouts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status, ...extra }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success('Updated', `Payout marked as ${status}`);
        fetchPayouts();
      } else {
        toast.error('Error', json.message || 'Failed to update payout');
      }
    } catch {
      toast.error('Error', 'Network error while updating payout');
    } finally {
      setIsUpdating(false);
    }
  };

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
          {p.driverOrStaffAvatar ? (
            <img
              src={p.driverOrStaffAvatar}
              alt={p.driverOrStaffName}
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
              className="w-9 h-9 rounded-full object-cover ring-2 ring-slate-200 shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-primary-light text-primary font-semibold text-xs flex items-center justify-center ring-2 ring-slate-200 shrink-0">
              {p.driverOrStaffName?.charAt(0)?.toUpperCase() || 'D'}
            </div>
          )}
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
      render: (p) => <span className="font-bold text-slate-900 text-[13px]">₹{(p.grossAmount ?? 0).toLocaleString('en-IN')}</span>,
    },
    {
      key: 'platformCommission',
      header: 'Deductions',
      align: 'right',
      className: 'w-px whitespace-nowrap',
      render: (p) => (
        <div className="text-right whitespace-nowrap">
          <p className="text-rose-700 font-semibold text-xs">-₹{(p.platformCommission ?? 0).toLocaleString('en-IN')} (Comm)</p>
          <p className="text-[11px] text-slate-600 font-medium">-₹{(p.taxDeducted ?? 0).toLocaleString('en-IN')} (TDS)</p>
        </div>
      ),
    },
    {
      key: 'netPayout',
      header: 'Net Payout',
      align: 'right',
      className: 'w-px whitespace-nowrap',
      render: (p) => <span className="font-bold text-emerald-700 text-[13px]">₹{(p.netPayout ?? 0).toLocaleString('en-IN')}</span>,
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
      render: (p: any) => (
        <div className="whitespace-nowrap flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setSelectedPayout(p)}
            className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-xs rounded-lg transition-all flex items-center gap-1 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" /> View
          </button>
          {(p.status === 'Pending' || p.status === 'Pending Approval') && (
            <button
              type="button"
              onClick={() => {
                setActionNote('');
                setActionModal({ payout: p, type: 'Completed' });
              }}
              className="px-3 py-1.5 bg-[#023526] hover:bg-[#034834] text-white font-bold text-xs rounded-lg shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
            >
              <Check className="w-3.5 h-3.5" /> Approve
            </button>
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

      {/* Payout Details Modal */}
      {selectedPayout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-800">Payout Details</h3>
                <p className="text-xs text-slate-500">{selectedPayout.payoutId || selectedPayout.id}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPayout(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Driver</span>
                <span className="font-medium text-slate-800">{selectedPayout.driverOrStaffName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Phone</span>
                <span className="text-slate-700">{selectedPayout.driverPhone || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Bank / UPI</span>
                <span className="text-slate-700">{selectedPayout.bankAccount || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Gross Amount</span>
                <span className="font-medium text-slate-800">₹{(selectedPayout.grossAmount ?? 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Platform Commission</span>
                <span className="text-rose-600">-₹{(selectedPayout.platformCommission ?? 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">TDS</span>
                <span className="text-slate-600">-₹{(selectedPayout.taxDeducted ?? 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200">
                <span className="font-semibold text-slate-800">Net Payout</span>
                <span className="font-bold text-emerald-700">₹{(selectedPayout.netPayout ?? 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status</span>
                <span className="font-medium text-slate-800">{selectedPayout.status}</span>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              {(selectedPayout.status === 'Pending' || selectedPayout.status === 'Pending Approval') && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const p = selectedPayout;
                      setSelectedPayout(null);
                      setActionNote('');
                      setActionModal({ payout: p, type: 'Rejected' });
                    }}
                    className="px-4 py-2 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg cursor-pointer"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const p = selectedPayout;
                      setSelectedPayout(null);
                      setActionNote('');
                      setActionModal({ payout: p, type: 'Completed' });
                    }}
                    className="px-4 py-2 text-xs font-medium text-white bg-primary hover:bg-primary-hover rounded-lg cursor-pointer"
                  >
                    Approve Payout
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setSelectedPayout(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Approve / Reject Confirmation Modal */}
      {actionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-800">
                {actionModal.type === 'Completed' ? 'Approve Payout' : 'Reject Payout'}
              </h3>
              <button
                type="button"
                onClick={() => setActionModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm">
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Driver</span>
                  <span className="font-medium text-slate-800">{actionModal.payout.driverOrStaffName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Net Payout</span>
                  <span className="font-bold text-emerald-700">
                    ₹{(actionModal.payout.netPayout ?? 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Bank / UPI</span>
                  <span className="text-slate-700">{actionModal.payout.bankAccount || 'N/A'}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  {actionModal.type === 'Completed'
                    ? 'Transaction / UTR Reference (Optional)'
                    : 'Rejection Reason'}
                </label>
                <input
                  type="text"
                  value={actionNote}
                  onChange={(e) => setActionNote(e.target.value)}
                  placeholder={
                    actionModal.type === 'Completed'
                      ? 'e.g. UTR1234567890'
                      : 'Enter reason for rejection'
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setActionModal(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isUpdating}
                onClick={async () => {
                  const extra =
                    actionModal.type === 'Completed'
                      ? { transactionId: actionNote }
                      : { rejectionReason: actionNote };
                  await updatePayoutStatus(actionModal.payout.id, actionModal.type, extra);
                  setActionModal(null);
                }}
                className={`px-4 py-2 text-xs font-medium text-white rounded-lg cursor-pointer disabled:opacity-60 ${
                  actionModal.type === 'Completed'
                    ? 'bg-primary hover:bg-primary-hover'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {isUpdating
                  ? 'Updating...'
                  : actionModal.type === 'Completed'
                  ? 'Confirm Approve'
                  : 'Confirm Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

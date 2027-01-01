'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRentalStore } from '@/store/useRentalStore';
import { useTransactionStore } from '@/store/useTransactionStore';
import { useToast } from '@/context/ToastContext';
import { SmartAvatar } from '@/components/ui/SmartAvatar';
import {
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Clock,
  RotateCcw,
  FileText,
  ExternalLink,
  RefreshCw,
  Copy,
  Check,
  Phone,
  Mail,
  X,
  AlertTriangle,
} from 'lucide-react';
import { Transaction } from '@/types';

interface TransactionDetailsViewProps {
  transactionId?: string;
}

const getStatusBadgeClasses = (status: string) => {
  switch (status) {
    case 'Success':
      return 'bg-[#10b981]/10 text-[#059669]';
    case 'Pending':
      return 'bg-[#f59e0b]/10 text-[#d97706]';
    case 'Failed':
      return 'bg-[#ef4444]/10 text-[#dc2626]';
    case 'Refunded':
      return 'bg-[#8b5cf6]/10 text-[#7c3aed]';
    default:
      return 'bg-[#f3f4f6] text-[#4b5563]';
  }
};

const getServiceBadgeClasses = (service: string) => {
  switch (service) {
    case 'Driver Local':
      return 'bg-[#3b82f6]/10 text-[#2563eb]';
    case 'Driver Outstation':
      return 'bg-[#6366f1]/10 text-[#4f46e5]';
    case 'Valet Staff':
      return 'bg-[#10b981]/10 text-[#059669]';
    case 'Subscription':
    case 'Driver Subscription':
      return 'bg-[#8b5cf6]/10 text-[#7c3aed]';
    default:
      return 'bg-[#f3f4f6] text-[#4b5563]';
  }
};

export default function TransactionDetailsView({ transactionId }: TransactionDetailsViewProps = {}) {
  const { toast } = useToast();
  const { customers, driverBookings } = useRentalStore();
  const {
    currentTransaction,
    isDetailLoading,
    isUpdating,
    fetchTransactionById,
    updateTransactionStatus,
  } = useTransactionStore();

  const [copiedId, setCopiedId] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [refundReason, setRefundReason] = useState('Customer Request / Dispute');
  const [refundAmountInput, setRefundAmountInput] = useState<string>('');

  useEffect(() => {
    if (transactionId) {
      loadData(transactionId);
    }
  }, [transactionId]);

  const loadData = async (id: string) => {
    setLoadError(null);
    const res = await fetchTransactionById(id);
    if (!res.success) {
      setLoadError(res.error || 'Failed to load transaction details.');
    }
  };

  const handleCopy = (text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedId(true);
      toast.success('Copied to Clipboard', `Transaction ID "${text}" copied.`);
      setTimeout(() => setCopiedId(false), 2000);
    }
  };

  const handleStatusChange = async (newStatus: Transaction['status']) => {
    if (!currentTransaction || currentTransaction.status === newStatus || isUpdating) return;

    const res = await updateTransactionStatus(
      currentTransaction.id || (currentTransaction as any)._id || currentTransaction.transactionId,
      newStatus
    );

    if (res.success) {
      toast.success('Status Updated', `Transaction status changed to "${newStatus}".`);
    } else {
      toast.error('Update Failed', res.error || 'Could not update status.');
    }
  };

  const handleConfirmRefund = async () => {
    if (!currentTransaction || isUpdating) return;

    const amountNum = refundAmountInput ? Number(refundAmountInput) : currentTransaction.amount;
    if (isNaN(amountNum) || amountNum <= 0) {
      toast.error('Invalid Amount', 'Please specify a valid refund amount.');
      return;
    }
    if (amountNum > currentTransaction.amount) {
      toast.error(
        'Amount Too High',
        `Refund cannot exceed original amount of ₹${currentTransaction.amount.toLocaleString('en-IN')}.`
      );
      return;
    }

    const res = await updateTransactionStatus(
      currentTransaction.id || (currentTransaction as any)._id || currentTransaction.transactionId,
      'Refunded',
      amountNum
    );

    if (res.success) {
      toast.success(
        'Refund Processed',
        `₹${amountNum.toLocaleString('en-IN')} refund completed for ${currentTransaction.transactionId}.`
      );
      setShowRefundModal(false);
    } else {
      toast.error('Refund Failed', res.error || 'Could not process refund.');
    }
  };

  // Loading skeleton
  if (isDetailLoading && !currentTransaction) {
    return (
      <div className="space-y-6 pb-10 animate-pulse">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-[#e5e7eb]" />
          <div className="space-y-2">
            <div className="h-5 w-52 rounded bg-[#e5e7eb]" />
            <div className="h-3 w-72 rounded bg-[#e5e7eb]" />
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="h-64 bg-white rounded-xl border border-[#e5e7eb]" />
            <div className="h-40 bg-white rounded-xl border border-[#e5e7eb]" />
          </div>
          <div className="space-y-6">
            <div className="h-48 bg-white rounded-xl border border-[#e5e7eb]" />
            <div className="h-44 bg-white rounded-xl border border-[#e5e7eb]" />
          </div>
        </div>
      </div>
    );
  }

  // Error / Not found state
  if (loadError || !currentTransaction) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center">
        <div className="card-white p-8 space-y-4">
          <div className="w-12 h-12 mx-auto rounded-full bg-[#ef4444]/10 text-[#dc2626] flex items-center justify-center">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-base font-semibold text-[#111827]">Transaction Not Found</h2>
          <p className="text-sm text-[#6b7280]">
            {loadError ||
              `Could not find any financial record matching ID "${transactionId}". It may have been archived or removed.`}
          </p>
          <div className="flex items-center justify-center gap-2.5 pt-2">
            <button
              onClick={() => transactionId && loadData(transactionId)}
              className="px-3.5 py-2 bg-white hover:bg-[#f9fafb] border border-[#e5e7eb] text-[#374151] text-sm font-medium rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Try Again</span>
            </button>
            <Link
              href="/admin/transactions"
              className="px-3.5 py-2 bg-[#023526] hover:bg-[#034834] text-white text-sm font-medium rounded-lg transition-colors inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Transactions</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const transaction = currentTransaction;

  const relatedCustomer =
    transaction.customer ||
    customers.find(
      (c) =>
        c.name?.toLowerCase() === transaction.customerOrDriverName?.toLowerCase() ||
        c.id === (transaction as any).customerId
    );

  const relatedBooking =
    transaction.booking ||
    driverBookings.find(
      (b) => b.id === transaction.bookingId || b.bookingNumber === transaction.bookingId
    );

  const displayDate = transaction.date || (transaction as any).paymentDate || 'Just now';

  const totalAmount = transaction.amount || 0;
  const payoutAmount = transaction.payoutAmount || 0;
  const commissionAmount = transaction.platformCommission || 0;
  const payoutRatio = totalAmount > 0 ? Math.round((payoutAmount / totalAmount) * 100) : 0;
  const commissionRatio = totalAmount > 0 ? Math.round((commissionAmount / totalAmount) * 100) : 0;

  const auditTimeline = [
    {
      label: 'Payment Initiated',
      desc: 'Customer initiated payment session',
      date: displayDate,
      completed: true,
    },
    {
      label: 'Gateway Authorized',
      desc: `Authorized via ${transaction.method || 'Online Channel'}`,
      date: displayDate,
      completed: transaction.status !== 'Failed',
    },
    {
      label: 'Settlement Completed',
      desc:
        transaction.status === 'Success'
          ? 'Funds confirmed and settled'
          : 'Awaiting settlement reconciliation',
      date:
        transaction.status === 'Success' || transaction.status === 'Refunded'
          ? displayDate
          : 'Pending',
      completed: transaction.status === 'Success' || transaction.status === 'Refunded',
    },
    {
      label: transaction.status === 'Refunded' ? 'Refund Disbursed' : 'Receipt Generated',
      desc:
        transaction.status === 'Refunded'
          ? `Refund of ₹${(transaction.refundAmount || transaction.amount).toLocaleString('en-IN')} completed`
          : 'Electronic receipt available',
      date:
        transaction.status === 'Success' || transaction.status === 'Refunded'
          ? displayDate
          : 'Pending',
      completed: transaction.status === 'Success' || transaction.status === 'Refunded',
    },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Unboxed Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <Link
            href="/admin/transactions"
            className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#e5e7eb] bg-white text-[#4b5563] hover:bg-[#f9fafb] hover:text-[#111827] transition-colors"
            title="Back to Transactions"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-lg font-medium tracking-tight text-[#111827]">
                Transaction #{transaction.transactionId}
              </h1>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${getStatusBadgeClasses(
                  transaction.status
                )}`}
              >
                {transaction.status}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[#6b7280]">
              {transaction.serviceType} · {transaction.method || 'Online'} · {displayDate}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleCopy(transaction.transactionId)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white px-3 py-2 text-xs font-medium text-[#374151] hover:bg-[#f9fafb] transition-colors cursor-pointer"
          >
            {copiedId ? (
              <Check className="w-3.5 h-3.5 text-[#10b981]" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#6b7280]" />
            )}
            <span>{copiedId ? 'Copied' : 'Copy ID'}</span>
          </button>

          <button
            type="button"
            onClick={() => transactionId && loadData(transactionId)}
            disabled={isDetailLoading}
            className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-lg border border-[#e5e7eb] bg-white text-[#4b5563] hover:bg-[#f9fafb] transition-colors cursor-pointer disabled:opacity-50"
            title="Refresh Details"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isDetailLoading ? 'animate-spin text-[#023526]' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white px-3 py-2 text-xs font-medium text-[#374151] hover:bg-[#f9fafb] transition-colors cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-[#6b7280]" />
            <span className="hidden sm:inline">Print Receipt</span>
          </button>

          <div className="flex items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white px-2.5 py-1.5">
            <span className="text-xs text-[#6b7280]">Status:</span>
            <select
              value={transaction.status}
              disabled={isUpdating}
              onChange={(e) => {
                const newStatus = e.target.value as Transaction['status'];
                if (newStatus === 'Refunded') {
                  setRefundAmountInput(String(transaction.amount));
                  setShowRefundModal(true);
                } else {
                  handleStatusChange(newStatus);
                }
              }}
              className="text-xs bg-transparent font-medium text-[#111827] focus:outline-none cursor-pointer"
            >
              <option value="Success">Success</option>
              <option value="Pending">Pending</option>
              <option value="Failed">Failed</option>
              <option value="Refunded">Refunded</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main 3-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns */}
        <div className="lg:col-span-2 space-y-6">
          {/* Payment Summary & Revenue Split Card */}
          <div className="card-white">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5e7eb] bg-white rounded-t-xl">
              <h2 className="text-base font-semibold text-[#111827]">Payment Summary</h2>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${getServiceBadgeClasses(
                  transaction.serviceType
                )}`}
              >
                {transaction.serviceType}
              </span>
            </div>

            {/* 4-column summary strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#e5e7eb] border-b border-[#e5e7eb]">
              <div className="px-5 py-3.5">
                <p className="text-xs text-[#6b7280]">Reference ID</p>
                <p className="mt-1 text-sm font-semibold text-[#111827] truncate" title={transaction.transactionId}>
                  {transaction.transactionId}
                </p>
              </div>
              <div className="px-5 py-3.5">
                <p className="text-xs text-[#6b7280]">Payment Method</p>
                <p className="mt-1 text-sm font-semibold text-[#111827]">
                  {transaction.method || 'UPI'}
                </p>
              </div>
              <div className="relative group px-5 py-3.5">
                <p className="text-xs text-[#6b7280]">Booking Ref</p>
                <p
                  className="mt-1 text-sm font-semibold text-[#111827] truncate cursor-default"
                  title={transaction.bookingId || undefined}
                >
                  {transaction.bookingId || 'N/A'}
                </p>
                {transaction.bookingId && (
                  <div className="pointer-events-none invisible opacity-0 group-hover:visible group-hover:opacity-100 transition-opacity duration-150 absolute left-5 bottom-full mb-2 z-30 whitespace-nowrap rounded-lg bg-[#111827] px-2.5 py-1.5 text-xs font-medium text-white shadow-lg">
                    {transaction.bookingId}
                    <span className="absolute left-4 top-full -mt-1 h-2 w-2 rotate-45 bg-[#111827]" />
                  </div>
                )}
              </div>
              <div className="px-5 py-3.5">
                <p className="text-xs text-[#6b7280]">Settlement</p>
                <p
                  className={`mt-1 text-sm font-semibold ${
                    transaction.status === 'Success'
                      ? 'text-[#059669]'
                      : transaction.status === 'Pending'
                        ? 'text-[#d97706]'
                        : transaction.status === 'Refunded'
                          ? 'text-[#7c3aed]'
                          : 'text-[#dc2626]'
                  }`}
                >
                  {transaction.status === 'Success' ? 'Settled' : transaction.status}
                </p>
              </div>
            </div>

            {/* Highlighted Total Bar */}
            <div className="mx-5 my-4 rounded-xl bg-[#023526] px-4 py-3.5 flex items-center justify-between text-white">
              <div>
                <p className="text-xs text-white/75">Gross Customer Paid</p>
                <p className="text-[11px] text-white/60">
                  {displayDate} · {transaction.method || 'Online Gateway'}
                </p>
              </div>
              <span className="text-xl font-semibold">
                ₹{totalAmount.toLocaleString('en-IN')}
              </span>
            </div>

            {/* Split Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 px-5 pb-4">
              <div className="rounded-xl bg-[#10b981]/10 px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-[#065f46]">Driver / Provider Payout</p>
                  <p className="text-[11px] text-[#047857]/80">{payoutRatio}% share</p>
                </div>
                <span className="text-base font-semibold text-[#065f46]">
                  ₹{payoutAmount.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="rounded-xl bg-[#f3f4f6] px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-[#374151]">Platform Commission</p>
                  <p className="text-[11px] text-[#6b7280]">{commissionRatio}% retained</p>
                </div>
                <span className="text-base font-semibold text-[#111827]">
                  ₹{commissionAmount.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Slim split ratio bar + optional refund row */}
            <div className="px-5 pb-5 space-y-3">
              <div className="w-full h-2 bg-[#f3f4f6] rounded-full overflow-hidden flex">
                <div
                  style={{ width: `${payoutRatio}%` }}
                  className="bg-[#10b981] h-full"
                  title={`Payout: ${payoutRatio}%`}
                />
                <div
                  style={{ width: `${commissionRatio}%` }}
                  className="bg-[#023526] h-full"
                  title={`Commission: ${commissionRatio}%`}
                />
              </div>

              {transaction.refundAmount > 0 && (
                <div className="flex justify-between items-center pt-2 border-t border-[#f3f4f6] text-sm">
                  <span className="text-[#dc2626] font-medium">Refund Disbursed</span>
                  <span className="font-semibold text-[#dc2626]">
                    -₹{transaction.refundAmount.toLocaleString('en-IN')}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Payer / Account Card */}
          <div className="card-white overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5e7eb] bg-white">
              <h2 className="text-base font-semibold text-[#111827]">Payer / Account</h2>
              {relatedCustomer?.id && (
                <Link
                  href={`/admin/customers/${relatedCustomer.id}`}
                  className="text-xs font-medium text-[#023526] hover:underline inline-flex items-center gap-1"
                >
                  <span>Customer Profile</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              )}
            </div>

            <div className="p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <SmartAvatar
                  name={transaction.customerOrDriverName}
                  src={relatedCustomer?.avatar}
                  gradient="sky"
                  size="md"
                  className="h-11 w-11"
                />
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-[#111827] truncate">
                      {transaction.customerOrDriverName}
                    </p>
                    <span className="inline-flex items-center rounded-full bg-[#f3f4f6] px-2 py-0.5 text-[11px] font-medium text-[#4b5563]">
                      Account Payer
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6b7280]">
                    {relatedCustomer?.phone && (
                      <a
                        href={`tel:${relatedCustomer.phone}`}
                        className="hover:text-[#023526] inline-flex items-center gap-1"
                      >
                        <Phone className="w-3.5 h-3.5 text-[#9ca3af]" />
                        <span>{relatedCustomer.phone}</span>
                      </a>
                    )}
                    {relatedCustomer?.email && (
                      <a
                        href={`mailto:${relatedCustomer.email}`}
                        className="hover:text-[#023526] inline-flex items-center gap-1"
                      >
                        <Mail className="w-3.5 h-3.5 text-[#9ca3af]" />
                        <span>{relatedCustomer.email}</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Linked Driver Card (if present) */}
          {transaction.driver && (
            <div className="card-white overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5e7eb] bg-white">
                <h2 className="text-base font-semibold text-[#111827]">Assigned Driver Partner</h2>
                {transaction.driver.id && (
                  <Link
                    href={`/admin/drivers/${transaction.driver.id}`}
                    className="text-xs font-medium text-[#023526] hover:underline inline-flex items-center gap-1"
                  >
                    <span>Driver Profile</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                )}
              </div>

              <div className="p-5 flex items-center gap-3.5">
                <SmartAvatar
                  name={transaction.driver.name}
                  src={transaction.driver.avatar}
                  gradient="emerald"
                  size="md"
                  fallback="D"
                  className="h-11 w-11"
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#111827] truncate">
                    {transaction.driver.name}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#6b7280] mt-0.5">
                    <span>{transaction.driver.driverId}</span>
                    {transaction.driver.phone && (
                      <>
                        <span>·</span>
                        <a
                          href={`tel:${transaction.driver.phone}`}
                          className="hover:text-[#023526]"
                        >
                          {transaction.driver.phone}
                        </a>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Linked Booking Card (if present) */}
          {relatedBooking && (
            <div className="card-white overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5e7eb] bg-white">
                <h2 className="text-base font-semibold text-[#111827]">Linked Booking</h2>
                {relatedBooking.id && (
                  <Link
                    href={`/admin/driver-bookings/${relatedBooking.id}`}
                    className="text-xs font-medium text-[#023526] hover:underline inline-flex items-center gap-1"
                  >
                    <span>View Booking</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#e5e7eb]">
                <div className="px-5 py-3.5">
                  <p className="text-xs text-[#6b7280]">Booking ID</p>
                  <p className="mt-1 text-sm font-semibold text-[#111827]">
                    {relatedBooking.bookingNumber}
                  </p>
                </div>
                <div className="px-5 py-3.5">
                  <p className="text-xs text-[#6b7280]">Trip Type</p>
                  <p className="mt-1 text-sm font-semibold text-[#111827]">
                    {(relatedBooking as any).tripType || (relatedBooking as any).bookingType || 'Local'}
                  </p>
                </div>
                <div className="px-5 py-3.5">
                  <p className="text-xs text-[#6b7280]">Booking Status</p>
                  <p className="mt-1 text-sm font-semibold text-[#059669]">
                    {relatedBooking.status || 'Completed'}
                  </p>
                </div>
              </div>

              {relatedBooking.pickupLocation && (
                <div className="px-5 py-3.5 border-t border-[#e5e7eb] text-xs text-[#4b5563]">
                  <span className="text-[#6b7280] mr-1.5">Route:</span>
                  <span className="font-medium text-[#111827]">
                    {relatedBooking.pickupLocation}
                    {(relatedBooking as any).dropLocation || (relatedBooking as any).destinationLocation
                      ? ` → ${(relatedBooking as any).dropLocation || (relatedBooking as any).destinationLocation}`
                      : ''}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          {/* Gateway Channel Card */}
          <div className="card-white overflow-hidden">
            <div className="px-5 py-4 border-b border-[#e5e7eb] bg-white">
              <h2 className="text-base font-semibold text-[#111827]">Gateway Channel</h2>
            </div>
            <div className="divide-y divide-[#f3f4f6] text-sm">
              <div className="px-5 py-3 flex justify-between items-center">
                <span className="text-[#6b7280]">Payment Gateway</span>
                <span className="font-medium text-[#111827]">Razorpay / Bank API</span>
              </div>
              <div className="px-5 py-3 flex justify-between items-center">
                <span className="text-[#6b7280]">Method Type</span>
                <span className="font-medium text-[#111827]">{transaction.method || 'Online'}</span>
              </div>
              <div className="px-5 py-3 flex justify-between items-center">
                <span className="text-[#6b7280]">Currency</span>
                <span className="font-medium text-[#111827]">INR (₹)</span>
              </div>
            </div>
          </div>

          {/* Administrative Controls Card */}
          <div className="card-white overflow-hidden">
            <div className="px-5 py-4 border-b border-[#e5e7eb] bg-white">
              <h2 className="text-base font-semibold text-[#111827]">Administrative Controls</h2>
            </div>
            <div className="p-4 space-y-2">
              {transaction.status !== 'Success' && (
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => handleStatusChange('Success')}
                  className="w-full py-2 px-3 text-sm font-medium text-white bg-[#023526] hover:bg-[#034834] rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Mark as Verified Success</span>
                </button>
              )}

              {transaction.status !== 'Refunded' && (
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => {
                    setRefundAmountInput(String(transaction.amount));
                    setShowRefundModal(true);
                  }}
                  className="w-full py-2 px-3 text-sm font-medium text-[#7c3aed] bg-[#8b5cf6]/10 hover:bg-[#8b5cf6]/20 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Process Full Refund</span>
                </button>
              )}

              {transaction.status !== 'Failed' && (
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => handleStatusChange('Failed')}
                  className="w-full py-2 px-3 text-sm font-medium text-[#dc2626] bg-[#ef4444]/10 hover:bg-[#ef4444]/20 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <AlertCircle className="w-4 h-4" />
                  <span>Mark as Failed</span>
                </button>
              )}
            </div>
          </div>

          {/* Audit Timeline Card */}
          <div className="card-white overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5e7eb] bg-white">
              <h2 className="text-base font-semibold text-[#111827]">Audit Timeline</h2>
              <Clock className="w-4 h-4 text-[#9ca3af]" />
            </div>
            <div className="p-5">
              <ol className="relative space-y-4 border-l border-[#e5e7eb] pl-5">
                {auditTimeline.map((step, idx) => (
                  <li key={idx} className="relative">
                    <span
                      className={`absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full ring-4 ring-white ${
                        step.completed ? 'bg-[#023526]' : 'bg-[#d1d5db]'
                      }`}
                    />
                    <p
                      className={`text-sm leading-none ${
                        step.completed ? 'font-medium text-[#111827]' : 'text-[#9ca3af]'
                      }`}
                    >
                      {step.label}
                    </p>
                    <p className="mt-1 text-xs text-[#6b7280]">{step.date}</p>
                    <p className="mt-0.5 text-xs text-[#9ca3af]">{step.desc}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>

      {/* Refund Confirmation Modal */}
      {showRefundModal && (
        <div
          onClick={() => !isUpdating && setShowRefundModal(false)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-xl border border-[#e5e7eb] max-w-md w-full overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#e5e7eb] flex items-center justify-between bg-white">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#8b5cf6]/10 text-[#7c3aed] flex items-center justify-center shrink-0">
                  <RotateCcw className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#111827]">Confirm Transaction Refund</h3>
                  <p className="text-xs text-[#6b7280]">{transaction.transactionId}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !isUpdating && setShowRefundModal(false)}
                className="p-1.5 rounded-lg text-[#9ca3af] hover:text-[#374151] hover:bg-[#f3f4f6] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm">
              <div className="rounded-xl bg-[#f3f4f6]/70 p-3.5 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#6b7280]">Payer / Customer</span>
                  <span className="font-medium text-[#111827]">
                    {transaction.customerOrDriverName}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6b7280]">Original Paid Amount</span>
                  <span className="font-medium text-[#111827]">
                    ₹{totalAmount.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6b7280]">Payment Method</span>
                  <span className="font-medium text-[#111827]">{transaction.method || 'Online'}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#374151]">
                  Refund Amount (₹)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6b7280] text-sm">
                    ₹
                  </span>
                  <input
                    type="number"
                    max={totalAmount}
                    min={1}
                    value={refundAmountInput}
                    onChange={(e) => setRefundAmountInput(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 border border-[#e5e7eb] rounded-lg text-sm text-[#111827] focus:outline-none focus:border-[#023526]"
                    placeholder={String(totalAmount)}
                  />
                </div>
                <div className="flex justify-between text-xs text-[#6b7280] pt-0.5">
                  <span>Max: ₹{totalAmount.toLocaleString('en-IN')}</span>
                  <button
                    type="button"
                    onClick={() => setRefundAmountInput(String(totalAmount))}
                    className="text-[#7c3aed] font-medium hover:underline cursor-pointer"
                  >
                    Set Full Amount
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#374151]">
                  Refund Reason
                </label>
                <select
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  className="w-full px-3 py-2 border border-[#e5e7eb] rounded-lg text-sm text-[#111827] bg-white focus:outline-none focus:border-[#023526] cursor-pointer"
                >
                  <option value="Customer Request / Dispute">Customer Request / Dispute</option>
                  <option value="Booking Cancelled by Customer">Booking Cancelled by Customer</option>
                  <option value="Driver / Service Unavailable">Driver / Service Unavailable</option>
                  <option value="Duplicate or Incorrect Payment">Duplicate or Incorrect Payment</option>
                  <option value="Service Quality Concern">Service Quality Concern</option>
                  <option value="Administrative Discretion">Administrative Discretion</option>
                </select>
              </div>

              <div className="p-3 bg-[#f59e0b]/10 rounded-xl flex items-start gap-2.5 text-xs text-[#92400e]">
                <AlertTriangle className="w-4 h-4 text-[#d97706] shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  Processing this refund will change the status to{' '}
                  <strong className="font-semibold">Refunded</strong> and record a disbursement.
                </p>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-white border-t border-[#e5e7eb] flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => setShowRefundModal(false)}
                className="px-3.5 py-2 text-sm font-medium text-[#374151] bg-white hover:bg-[#f3f4f6] border border-[#e5e7eb] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isUpdating}
                onClick={handleConfirmRefund}
                className="px-4 py-2 text-sm font-medium text-white bg-[#7c3aed] hover:bg-[#6d28d9] rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isUpdating ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <RotateCcw className="w-4 h-4" />
                    <span>Confirm Refund</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useToast } from '@/context/ToastContext';
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  Car,
  ChevronDown,
  Clock,
  CreditCard,
  Loader2,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  User,
  XCircle,
} from 'lucide-react';

interface PopulatedUser {
  _id?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  email?: string;
  custId?: string;
}

interface PopulatedDriver {
  _id?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  email?: string;
  driverId?: string;
  city?: string;
}

interface RejectedDriverEntry {
  driverId?: PopulatedDriver | null;
  reason?: string;
  rejectTime?: string;
}

interface JobDetail {
  _id: string;
  jobId: string;
  title: string;
  monthlySalary: number;
  hours?: number;
  joiningDate?: string;
  description?: string;
  paymentAmount: number;
  paymentMethod?: string;
  paymentStatus: 'pending' | 'paid' | 'failed';
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  validFrom?: string;
  validUntil?: string;
  status: 'active' | 'assigned' | 'expired' | 'closed';
  location?: string;
  jobType?: string;
  contactPhone?: string;
  userId?: PopulatedUser | null;
  driverId?: PopulatedDriver | null;
  assignedAt?: string;
  rejectedDrivers?: RejectedDriverEntry[];
  createdAt?: string;
}

const STATUS_BADGE: Record<string, string> = {
  active: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  assigned: 'bg-sky-50 text-sky-800 border-sky-200',
  expired: 'bg-amber-50 text-amber-800 border-amber-200',
  closed: 'bg-slate-100 text-slate-700 border-slate-200',
};

const STATUS_BAND: Record<
  string,
  { wrap: string; bar: string; dot: string; label: string; desc: string }
> = {
  active: {
    wrap: 'bg-gradient-to-r from-[#023526] to-emerald-800 border-[#023526] text-white',
    bar: 'bg-[#c5a880]',
    dot: 'bg-emerald-400 animate-pulse',
    label: 'Active Job Posting',
    desc: 'Visible to verified DRIVONIX drivers for applications.',
  },
  assigned: {
    wrap: 'bg-gradient-to-r from-sky-700 to-sky-600 border-sky-700 text-white',
    bar: 'bg-sky-300',
    dot: 'bg-white',
    label: 'Driver Assigned',
    desc: 'A driver has been assigned to this job posting.',
  },
  expired: {
    wrap: 'bg-gradient-to-r from-amber-600 to-amber-500 border-amber-600 text-white',
    bar: 'bg-amber-200',
    dot: 'bg-white',
    label: 'Posting Expired',
    desc: 'Validity window ended. Reactivate or close as needed.',
  },
  closed: {
    wrap: 'bg-gradient-to-r from-rose-700 to-rose-600 border-rose-700 text-white',
    bar: 'bg-rose-300',
    dot: 'bg-white',
    label: 'Posting Closed',
    desc: 'This job posting has been closed and is no longer listed.',
  },
};

const PAYMENT_BADGE: Record<string, string> = {
  paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  failed: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function JobPostingDetailsView({ id }: { id: string }) {
  const { toast } = useToast();
  const [job, setJob] = useState<JobDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);

  const fetchJob = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await fetch(`/api/admin/jobs/${id}`, {
        cache: 'no-store',
        credentials: 'include',
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to load job posting');
      }
      setJob(json.data);
    } catch (err: any) {
      toast.error('Error', err?.message || 'Unable to fetch job posting details.');
    } finally {
      setIsLoading(false);
    }
  }, [id, toast]);

  useEffect(() => {
    fetchJob();
  }, [fetchJob]);

  const handleStatusUpdate = async (nextStatus: JobDetail['status']) => {
    if (!job) return;
    try {
      setIsUpdating(true);
      const res = await fetch(`/api/admin/jobs/${job._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to update status');
      }
      setJob((prev) => (prev ? { ...prev, status: nextStatus } : prev));
      toast.success('Status Updated', `Job #${job.jobId} is now ${nextStatus}.`);
    } catch (err: any) {
      toast.error('Update Failed', err?.message || 'Unable to update status.');
    } finally {
      setIsUpdating(false);
    }
  };

  const formatDate = (iso?: string) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const formatDateTime = (iso?: string) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-[360px] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-primary" />
        <p className="text-xs font-medium text-slate-500">Loading job posting details...</p>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="card-white p-8 text-center space-y-3">
        <p className="text-sm font-semibold text-slate-800">Job posting not found.</p>
        <Link
          href="/admin/job-postings"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Job Postings
        </Link>
      </div>
    );
  }

  const customerName =
    [job.userId?.firstName, job.userId?.lastName].filter(Boolean).join(' ') || 'Customer';
  const driverName = [job.driverId?.firstName, job.driverId?.lastName].filter(Boolean).join(' ');

  const statusBand = STATUS_BAND[job.status] || STATUS_BAND.closed;

  return (
    <div className="space-y-6 pb-12">
      {/* Status Top Color Band */}
      <div className={`rounded-xl border shadow-2xs ${statusBand.wrap}`}>
        <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className={`w-2 h-2 rounded-full shrink-0 ${statusBand.dot}`} />
            <span className="text-xs font-semibold">{statusBand.label}</span>
            <span className="text-xs opacity-80 hidden sm:inline">· {statusBand.desc}</span>
          </div>
          <span className="text-[11px] font-mono font-semibold uppercase tracking-wider opacity-80">
            {job.jobId}
          </span>
        </div>
      </div>

      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/job-postings"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 shadow-2xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-lg font-semibold text-slate-900 font-mono">{job.jobId}</h1>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize border ${STATUS_BADGE[job.status] || STATUS_BADGE.closed
                  }`}
              >
                {job.status}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Created on {formatDateTime(job.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2">
            <label htmlFor="job-status-select" className="text-xs font-semibold text-slate-600">
              Status:
            </label>
            <div className="relative">
              <select
                id="job-status-select"
                value={job.status}
                disabled={isUpdating}
                onChange={(e) => handleStatusUpdate(e.target.value as JobDetail['status'])}
                className="appearance-none bg-white border border-slate-200 hover:border-slate-300 rounded-lg pl-3 pr-8 py-2 text-xs font-semibold text-slate-900 capitalize shadow-2xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer disabled:opacity-50"
              >
                <option value="active">Active</option>
                <option value="assigned">Assigned</option>
                <option value="expired">Expired</option>
                <option value="closed">Closed</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <button
            type="button"
            onClick={fetchJob}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer shadow-2xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Main 12-Col Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Cols: Job Overview & Rejected Drivers */}
        <div className="lg:col-span-8 space-y-6">
          <div className="card-white p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>{job.jobType ? job.jobType.replace('_', ' ') : 'Permanent Driver Job'}</span>
                </div>
                <h2 className="text-xl font-semibold text-slate-900 mt-1">{job.title}</h2>
                <div className="flex items-center gap-1.5 text-xs text-slate-600 mt-1.5">
                  <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{job.location || 'Hyderabad'}</span>
                </div>
              </div>

              <div className="text-right">
                <span className="text-[11px] font-medium text-slate-500 block">Monthly Salary</span>
                <span className="text-2xl font-semibold text-slate-900 tabular-nums">
                  ₹{Number(job.monthlySalary || 0).toLocaleString('en-IN')}
                </span>
                <span className="text-xs text-slate-500 block">/ month</span>
              </div>
            </div>

            {/* Key Schedule Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-emerald-700" /> Daily Hours
                </span>
                <span className="text-sm font-semibold text-slate-900 mt-1 block">
                  {job.hours ? `${job.hours} hrs / day` : 'Full Day'}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-emerald-700" /> Joining Date
                </span>
                <span className="text-sm font-semibold text-slate-900 mt-1 block">
                  {formatDate(job.joiningDate)}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-[11px] font-medium text-slate-500 block">Valid From</span>
                <span className="text-sm font-semibold text-slate-900 mt-1 block">
                  {formatDate(job.validFrom)}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-[11px] font-medium text-slate-500 block">Valid Until</span>
                <span className="text-sm font-semibold text-slate-900 mt-1 block">
                  {formatDate(job.validUntil)}
                </span>
              </div>
            </div>

            {/* Description */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Job Description
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {job.description || 'No description provided.'}
              </p>
            </div>
          </div>

          {/* Rejected Drivers Log */}
          <div className="card-white p-6">
            <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
              <XCircle className="w-4 h-4 text-rose-500" />
              <span>Rejected Drivers ({job.rejectedDrivers?.length || 0})</span>
            </h3>
            {job.rejectedDrivers && job.rejectedDrivers.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {job.rejectedDrivers.map((entry, idx) => {
                  const rName =
                    [entry.driverId?.firstName, entry.driverId?.lastName]
                      .filter(Boolean)
                      .join(' ') || 'Driver';
                  return (
                    <div key={idx} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="font-semibold text-slate-900 capitalize">{rName}</span>
                        {entry.driverId?.driverId && (
                          <span className="ml-2 font-mono text-[11px] text-slate-500">
                            ({entry.driverId.driverId})
                          </span>
                        )}
                        {entry.reason && (
                          <p className="text-slate-600 mt-0.5">Reason: {entry.reason}</p>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-500">
                        {formatDateTime(entry.rejectTime)}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-500">No drivers have rejected this posting.</p>
            )}
          </div>
        </div>

        {/* Right 4 Cols: Customer, Assigned Driver, Payment */}
        <div className="lg:col-span-4 space-y-6">
          {/* Customer Card */}
          <div className="card-white p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                  <User className="w-3.5 h-3.5" />
                </span>
                <span>Customer Details</span>
              </h3>
              {/* {job.userId?.custId && (
                <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[11px] font-mono font-semibold text-slate-700">
                  {job.userId.custId}
                </span>
              )} */}
            </div>

            <div className="space-y-3">
              <div>
                <div className="text-[11px] font-medium text-slate-500">
                  Full Name
                </div>
                <div className="text-sm font-semibold text-slate-900 capitalize mt-0.5">
                  {customerName}
                </div>
              </div>

              {(job.userId?.phone || job.contactPhone) && (
                <div>
                  <div className="text-[11px] font-medium text-slate-500">
                    Mobile Number
                  </div>
                  <a
                    href={`tel:${job.userId?.phone || job.contactPhone}`}
                    className="text-[13px] font-semibold text-slate-900 hover:text-emerald-700 flex items-center gap-1.5 tabular-nums mt-0.5"
                  >
                    <Phone className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span>{job.userId?.phone || job.contactPhone}</span>
                  </a>
                </div>
              )}

              {job.userId?.email && (
                <div>
                  <div className="text-[11px] font-medium text-slate-500">
                    Email Address
                  </div>
                  <a
                    href={`mailto:${job.userId.email}`}
                    className="text-[13px] font-semibold text-slate-900 hover:text-emerald-700 flex items-center gap-1.5 mt-0.5 break-all"
                  >
                    <Mail className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span>{job.userId.email}</span>
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Assigned Driver Card */}
          {/* <div className="card-white p-5 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Car className="w-3.5 h-3.5 text-emerald-700" /> Assigned Driver
            </h3>
            {driverName ? (
              <div className="space-y-1.5">
                <div className="text-sm font-semibold text-slate-900 capitalize">{driverName}</div>
                {job.driverId?.driverId && (
                  <div className="text-xs font-mono text-slate-500">{job.driverId.driverId}</div>
                )}
                {job.driverId?.phone && (
                  <a
                    href={`tel:${job.driverId.phone}`}
                    className="text-xs font-medium text-slate-700 hover:text-emerald-700 flex items-center gap-1.5 tabular-nums pt-1"
                  >
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>{job.driverId.phone}</span>
                  </a>
                )}
                {job.assignedAt && (
                  <div className="text-[11px] text-slate-500 pt-1">
                    Assigned: {formatDateTime(job.assignedAt)}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500">No driver assigned yet.</p>
            )}
          </div> */}

          {/* Payment Card */}
          <div className="card-white p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                  <CreditCard className="w-3.5 h-3.5" />
                </span>
                <span>Posting Payment</span>
              </h3>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize border ${PAYMENT_BADGE[job.paymentStatus] || PAYMENT_BADGE.pending
                  }`}
              >
                {job.paymentStatus}
              </span>
            </div>

            <div className="divide-y divide-slate-100 text-[13px]">
              <div className="py-2 flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600">Posting Fee</span>
                <span className="text-sm font-semibold text-slate-900 tabular-nums">
                  ₹{Number(job.paymentAmount || 0).toLocaleString('en-IN')}
                </span>
              </div>
              {job.paymentMethod && (
                <div className="py-2 flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-600">Payment Method</span>
                  <span className="text-xs font-semibold text-slate-900 uppercase">
                    {job.paymentMethod}
                  </span>
                </div>
              )}
              {job.razorpayOrderId && (
                <div className="py-2 flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-slate-600 shrink-0">Order ID</span>
                  <span className="font-mono text-xs font-semibold text-slate-900 truncate">
                    {job.razorpayOrderId}
                  </span>
                </div>
              )}
              {job.razorpayPaymentId && (
                <div className="py-2 flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-slate-600 shrink-0">Payment ID</span>
                  <span className="font-mono text-xs font-semibold text-slate-900 truncate">
                    {job.razorpayPaymentId}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

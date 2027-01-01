'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import DataTable, { Column } from '@/components/ui/DataTable';
import MetricCard from '@/components/ui/MetricCard';
import Modal from '@/components/ui/Modal';
import { useToast } from '@/context/ToastContext';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  DollarSign,
  Eye,
  Filter,
  MapPin,
  Phone,
  RefreshCw,
  UserCheck,
  XCircle,
} from 'lucide-react';

interface JobUserDetails {
  _id?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  email?: string;
  custId?: string;
}

interface JobDriverDetails {
  _id?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  email?: string;
  driverId?: string;
  city?: string;
}

interface JobPosting {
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
  validFrom?: string;
  validUntil?: string;
  status: 'active' | 'assigned' | 'expired' | 'closed';
  location?: string;
  jobType?: string;
  contactPhone?: string;
  userDetails?: JobUserDetails | null;
  driverDetails?: JobDriverDetails | null;
  createdAt?: string;
}

interface JobCounts {
  total: number;
  active: number;
  assigned: number;
  expired: number;
  closed: number;
  paidCount: number;
  totalRevenue: number;
}

const STATUS_BADGE: Record<string, string> = {
  active: 'bg-[#10b981]/10 text-[#10b981]',
  assigned: 'bg-[#3b82f6]/10 text-[#3b82f6]',
  expired: 'bg-[#f59e0b]/10 text-[#f59e0b]',
  closed: 'bg-[#f3f4f6] text-[#374151]',
};

const PAYMENT_BADGE: Record<string, string> = {
  paid: 'bg-[#10b981]/10 text-[#10b981]',
  pending: 'bg-[#f59e0b]/10 text-[#f59e0b]',
  failed: 'bg-[#ef4444]/10 text-[#ef4444]',
};

export default function JobPostingsView() {
  const { toast } = useToast();
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [counts, setCounts] = useState<JobCounts>({
    total: 0,
    active: 0,
    assigned: 0,
    expired: 0,
    closed: 0,
    paidCount: 0,
    totalRevenue: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [paymentFilter, setPaymentFilter] = useState('All');

  const [selectedJob, setSelectedJob] = useState<JobPosting | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchJobs = useCallback(
    async (silent = false) => {
      try {
        if (!silent) setIsLoading(true);
        else setIsRefreshing(true);

        const params = new URLSearchParams({
          page: String(page),
          limit: String(limit),
        });
        if (statusFilter !== 'All') params.set('status', statusFilter);
        if (paymentFilter !== 'All') params.set('paymentStatus', paymentFilter);
        if (search.trim()) params.set('search', search.trim());

        const res = await fetch(`/api/admin/jobs?${params.toString()}`, {
          cache: 'no-store',
          credentials: 'include',
        });
        const json = await res.json();

        if (!res.ok || !json.success) {
          throw new Error(json.error || 'Failed to load job postings');
        }

        setJobs(Array.isArray(json.data) ? json.data : []);
        if (json.counts) setCounts(json.counts);
        if (json.pagination) {
          setTotalItems(Number(json.pagination.total || 0));
          setTotalPages(Number(json.pagination.totalPages || 1));
        }
      } catch (err: any) {
        toast.error('Error', err?.message || 'Could not load job postings.');
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [page, limit, statusFilter, paymentFilter, search, toast],
  );

  useEffect(() => {
    fetchJobs(false);
  }, [fetchJobs]);

  const handleStatusChange = async (job: JobPosting, nextStatus: JobPosting['status']) => {
    try {
      setUpdatingId(job._id);
      const res = await fetch(`/api/admin/jobs/${job._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to update job status');
      }
      toast.success('Updated', `Job #${job.jobId} marked as ${nextStatus}.`);
      setSelectedJob((prev) => (prev && prev._id === job._id ? { ...prev, status: nextStatus } : prev));
      fetchJobs(true);
    } catch (err: any) {
      toast.error('Update Failed', err?.message || 'Unable to update status.');
    } finally {
      setUpdatingId(null);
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

  const getInitials = (name?: string) => {
    if (!name) return 'U';
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('');
  };

  const columns: Column<JobPosting>[] = [
    {
      key: 'jobId',
      header: 'Job Ref',
      className: 'whitespace-nowrap',
      render: (j) => (
        <div>
          <Link
            href={`/admin/job-postings/${j._id}`}
            className="font-semibold text-[#111827] hover:text-[#6366f1] transition-colors whitespace-nowrap"
          >
            {j.jobId}
          </Link>
          {j.createdAt && (
            <p className="text-xs text-[#6b7280] mt-0.5 whitespace-nowrap">
              {formatDate(j.createdAt)}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'title',
      header: 'Job Posting',
      render: (j) => (
        <div className="max-w-[240px]">
          <p className="font-medium text-[#111827] truncate" title={j.title}>
            {j.title}
          </p>
          <p className="text-xs text-[#6b7280] flex items-center gap-1 mt-0.5 truncate">
            <MapPin className="w-3.5 h-3.5 text-[#10b981] shrink-0" />
            <span className="truncate">{j.location || 'Hyderabad'}</span>
            {j.jobType ? <span className="capitalize">· {j.jobType.replace('_', ' ')}</span> : null}
          </p>
        </div>
      ),
    },
    {
      key: 'userDetails',
      header: 'Customer',
      className: 'whitespace-nowrap',
      render: (j) => {
        const name =
          [j.userDetails?.firstName, j.userDetails?.lastName].filter(Boolean).join(' ') ||
          'Customer';
        const phone = j.userDetails?.phone || j.contactPhone || '';
        return (
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-blue-600 text-xs font-semibold text-white">
              {getInitials(name)}
            </div>
            <div className="min-w-0">
              <p className="truncate font-medium text-[#111827] capitalize">{name}</p>
              {phone ? (
                <a
                  href={`tel:${phone}`}
                  className="truncate block text-xs text-[#6b7280] hover:text-[#6366f1] transition-colors tabular-nums"
                >
                  {phone}
                </a>
              ) : (
                <span className="text-xs text-[#6b7280]/70">—</span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: 'monthlySalary',
      header: 'Salary & Hours',
      className: 'whitespace-nowrap',
      render: (j) => (
        <div>
          <p className="font-semibold text-[#111827] tabular-nums whitespace-nowrap">
            ₹{Number(j.monthlySalary || 0).toLocaleString('en-IN')}
            <span className="text-xs font-normal text-[#6b7280]"> / mo</span>
          </p>
          <p className="text-xs text-[#6b7280] mt-0.5 whitespace-nowrap">
            {j.hours ? `${j.hours} hrs / day` : 'Full Day'}
          </p>
        </div>
      ),
    },
    {
      key: 'driverDetails',
      header: 'Assigned Driver',
      className: 'whitespace-nowrap',
      render: (j) => {
        const drvName = [j.driverDetails?.firstName, j.driverDetails?.lastName]
          .filter(Boolean)
          .join(' ');
        if (!drvName) {
          return <span className="text-xs text-[#6b7280]">Unassigned</span>;
        }
        return (
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-semibold text-white">
              {getInitials(drvName)}
            </div>
            <div className="min-w-0">
              <p className="truncate font-medium text-[#111827] capitalize">{drvName}</p>
              {j.driverDetails?.phone && (
                <p className="truncate text-xs text-[#6b7280] tabular-nums">
                  {j.driverDetails.phone}
                </p>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: 'paymentAmount',
      header: 'Posting Fee',
      className: 'whitespace-nowrap',
      render: (j) => (
        <div className="space-y-1">
          <p className="font-semibold text-[#111827] tabular-nums whitespace-nowrap">
            ₹{Number(j.paymentAmount || 0).toLocaleString('en-IN')}
          </p>
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize whitespace-nowrap ${PAYMENT_BADGE[j.paymentStatus] || PAYMENT_BADGE.pending
              }`}
          >
            {j.paymentStatus}
          </span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      className: 'whitespace-nowrap',
      render: (j) => (
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize whitespace-nowrap ${STATUS_BADGE[j.status] || STATUS_BADGE.closed
            }`}
        >
          {j.status}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      className: 'whitespace-nowrap',
      render: (j) => (
        <div className="flex items-center justify-end gap-1">
          <Link
            href={`/admin/job-postings/${j._id}`}
            className="flex h-8 w-8 items-center justify-center rounded-md bg-[#023526]/10 text-[#023526] transition-colors hover:bg-[#023526]/20"
            title="View Job Details"
            aria-label="View job"
          >
            <Eye className="h-4 w-4" />
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      {/* <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Job Posting Bookings
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            All permanent & monthly driver job postings created by customers.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchJobs(true)}
          disabled={isRefreshing}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer disabled:opacity-60 shadow-2xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
        </button>
      </div> */}

      {/* Global MetricCard Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Total Job Postings"
          value={isLoading ? '—' : counts.total}
          icon={Briefcase}
          accentColor="indigo"
          valueColor="text-[#111827]"
          active={statusFilter === 'All'}
          onClick={() => {
            setStatusFilter('All');
            setPage(1);
          }}
        />
        <MetricCard
          label="Active Openings"
          value={isLoading ? '—' : counts.active}
          icon={CheckCircle2}
          accentColor="emerald"
          valueColor="text-[#111827]"
          active={statusFilter === 'active'}
          onClick={() => {
            setStatusFilter('active');
            setPage(1);
          }}
        />
        <MetricCard
          label="Assigned Jobs"
          value={isLoading ? '—' : counts.assigned}
          icon={UserCheck}
          accentColor="blue"
          valueColor="text-[#111827]"
          active={statusFilter === 'assigned'}
          onClick={() => {
            setStatusFilter('assigned');
            setPage(1);
          }}
        />
        <MetricCard
          label="Posting Fee Revenue"
          value={isLoading ? '—' : `₹${Number(counts.totalRevenue || 0).toLocaleString('en-IN')}`}
          icon={DollarSign}
          accentColor="amber"
          valueColor="text-[#111827]"
          active={paymentFilter === 'paid'}
          onClick={() => {
            setPaymentFilter((prev) => (prev === 'paid' ? 'All' : 'paid'));
            setPage(1);
          }}
        />
      </div>

      {/* Data Table */}
      <DataTable<JobPosting>
        columns={columns}
        data={jobs}
        keyExtractor={(j) => j._id}
        isLoading={isLoading}
        searchPlaceholder="Search job #, title, location, customer..."
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        serverPagination={{
          currentPage: page,
          totalPages,
          totalItems,
          onPageChange: (p) => setPage(p),
          onPageSizeChange: (size) => {
            setLimit(size);
            setPage(1);
          },
        }}
        emptyMessage="No job posting bookings found."
        headerActions={
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 font-medium text-[#6b7280]">
              <Filter className="w-3.5 h-3.5" /> Filters:
            </span>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 text-sm bg-white border border-[#e5e7eb] rounded-lg px-3 font-medium text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#6366f1]"
            >
              <option value="All">All Statuses</option>
              <option value="active">Active</option>
              <option value="assigned">Assigned</option>
              <option value="expired">Expired</option>
              <option value="closed">Closed</option>
            </select>
            <select
              value={paymentFilter}
              onChange={(e) => {
                setPaymentFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 text-sm bg-white border border-[#e5e7eb] rounded-lg px-3 font-medium text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#6366f1]"
            >
              <option value="All">All Payments</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
            </select>
          </div>
        }
      />

      {/* Job Details Modal */}
      {selectedJob && (
        <Modal
          isOpen={Boolean(selectedJob)}
          onClose={() => setSelectedJob(null)}
          title={`Job Posting #${selectedJob.jobId}`}
        >
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{selectedJob.title}</h3>
                  <p className="text-slate-500 mt-0.5">{selectedJob.location || 'Hyderabad'}</p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold capitalize border ${STATUS_BADGE[selectedJob.status] || STATUS_BADGE.closed
                    }`}
                >
                  {selectedJob.status}
                </span>
              </div>
              {selectedJob.description && (
                <p className="text-slate-600 leading-relaxed pt-2 border-t border-slate-200/70">
                  {selectedJob.description}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl border border-slate-200">
                <div className="text-[10.5px] font-semibold uppercase text-slate-400">
                  Monthly Salary
                </div>
                <div className="text-sm font-bold text-slate-900 mt-1">
                  ₹{Number(selectedJob.monthlySalary || 0).toLocaleString('en-IN')}
                </div>
              </div>
              <div className="p-3 rounded-xl border border-slate-200">
                <div className="text-[10.5px] font-semibold uppercase text-slate-400">
                  Posting Fee ({selectedJob.paymentStatus})
                </div>
                <div className="text-sm font-bold text-slate-900 mt-1">
                  ₹{Number(selectedJob.paymentAmount || 0).toLocaleString('en-IN')}
                </div>
              </div>
              <div className="p-3 rounded-xl border border-slate-200">
                <div className="text-[10.5px] font-semibold uppercase text-slate-400">
                  Joining Date
                </div>
                <div className="font-semibold text-slate-800 mt-1">
                  {formatDate(selectedJob.joiningDate)}
                </div>
              </div>
              <div className="p-3 rounded-xl border border-slate-200">
                <div className="text-[10.5px] font-semibold uppercase text-slate-400">
                  Valid Until
                </div>
                <div className="font-semibold text-slate-800 mt-1">
                  {formatDate(selectedJob.validUntil)}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200">
              <span className="font-semibold text-slate-600">Update Status:</span>
              <div className="flex flex-wrap gap-2">
                {(['active', 'assigned', 'closed'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    disabled={updatingId === selectedJob._id || selectedJob.status === st}
                    onClick={() => handleStatusChange(selectedJob, st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize border transition-all cursor-pointer disabled:opacity-50 ${selectedJob.status === st
                      ? 'bg-primary text-white border-primary'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

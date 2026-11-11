'use client';

import React, { useState } from 'react';
import DataTable, { Column } from '@/components/ui/DataTable';
import { useToast } from '@/context/ToastContext';
import {
  Clock,
  Plus,
  Pencil,
  Trash2,
  X,
  Briefcase,
} from 'lucide-react';

export interface PermanentJobTier {
  id: string;
  totalHours: number; // Daily duty hours (e.g. 8, 10, 12)
  monthlySalary: number; // Monthly salary payable (₹)
  status: 'Active' | 'Inactive';
  createdAt: string;
}

const INITIAL_TIERS: PermanentJobTier[] = [
  {
    id: 'PJT-1',
    totalHours: 6,
    monthlySalary: 16000,
    status: 'Active',
    createdAt: '2026-11-07',
  },
  {
    id: 'PJT-2',
    totalHours: 7,
    monthlySalary: 19000,
    status: 'Active',
    createdAt: '2026-11-07',
  },
  {
    id: 'PJT-3',
    totalHours: 8,
    monthlySalary: 22000,
    status: 'Active',
    createdAt: '2026-11-08',
  },
  {
    id: 'PJT-4',
    totalHours: 9,
    monthlySalary: 25000,
    status: 'Active',
    createdAt: '2026-11-08',
  },
  {
    id: 'PJT-5',
    totalHours: 10,
    monthlySalary: 28000,
    status: 'Active',
    createdAt: '2026-11-09',
  },
  {
    id: 'PJT-6',
    totalHours: 11,
    monthlySalary: 31000,
    status: 'Active',
    createdAt: '2026-11-09',
  },
  {
    id: 'PJT-7',
    totalHours: 12,
    monthlySalary: 35000,
    status: 'Active',
    createdAt: '2026-11-10',
  },
  {
    id: 'PJT-8',
    totalHours: 14,
    monthlySalary: 40000,
    status: 'Active',
    createdAt: '2026-11-10',
  },
];

interface TierFormData {
  totalHours: number;
  monthlySalary: number;
  status: 'Active' | 'Inactive';
}

const EMPTY_FORM: TierFormData = {
  totalHours: 8,
  monthlySalary: 22000,
  status: 'Active',
};

export default function PermanentJobsView() {
  const { toast } = useToast();
  const [tiers, setTiers] = useState<PermanentJobTier[]>(INITIAL_TIERS);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<TierFormData>(EMPTY_FORM);

  // Open Add Modal
  const handleOpenAddModal = () => {
    setEditingId(null);
    setFormData(EMPTY_FORM);
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (tier: PermanentJobTier) => {
    setEditingId(tier.id);
    setFormData({
      totalHours: tier.totalHours,
      monthlySalary: tier.monthlySalary,
      status: tier.status,
    });
    setIsModalOpen(true);
  };

  // Delete Tier
  const handleDeleteTier = (id: string, hours: number) => {
    if (confirm(`Are you sure you want to delete the ${hours} Hours salary tier?`)) {
      setTiers((prev) => prev.filter((t) => t.id !== id));
      toast.success('Deleted', `${hours} Hours duty salary tier removed.`);
    }
  };

  // Toggle Status
  const handleToggleStatus = (tier: PermanentJobTier) => {
    const nextStatus = tier.status === 'Active' ? 'Inactive' : 'Active';
    setTiers((prev) =>
      prev.map((t) => (t.id === tier.id ? { ...t, status: nextStatus } : t))
    );
    toast.info('Status Updated', `${tier.totalHours} Hours tier is now ${nextStatus}.`);
  };

  // Submit Form (Add or Edit)
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.totalHours <= 0) {
      toast.error('Validation Error', 'Total hours must be greater than 0.');
      return;
    }

    if (formData.monthlySalary <= 0) {
      toast.error('Validation Error', 'Salary must be greater than 0.');
      return;
    }

    if (editingId) {
      setTiers((prev) =>
        prev.map((t) =>
          t.id === editingId
            ? {
              ...t,
              totalHours: Number(formData.totalHours),
              monthlySalary: Number(formData.monthlySalary),
              status: formData.status,
            }
            : t
        )
      );
      toast.success('Updated', `${formData.totalHours} Hours salary tier updated.`);
    } else {
      const newTier: PermanentJobTier = {
        id: `PJT-${Date.now()}`,
        totalHours: Number(formData.totalHours),
        monthlySalary: Number(formData.monthlySalary),
        status: formData.status,
        createdAt: new Date().toISOString().split('T')[0],
      };
      setTiers((prev) => [...prev, newTier].sort((a, b) => a.totalHours - b.totalHours));
      toast.success('Added', `${newTier.totalHours} Hours salary tier added.`);
    }

    setIsModalOpen(false);
  };

  // Define Columns for Global DataTable
  const columns: Column<PermanentJobTier>[] = [
    {
      key: 'totalHours',
      header: 'Total Hours (Daily Duty)',
      render: (tier) => (
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
            <Clock className="w-3.5 h-3.5 mr-1 text-[#023526]" />
            {tier.totalHours} Hours / Day
          </span>
        </div>
      ),
    },
    {
      key: 'monthlySalary',
      header: 'Monthly Salary Payable (₹)',
      render: (tier) => (
        <div className="font-bold text-[#023526] text-sm">
          ₹{tier.monthlySalary.toLocaleString()}
          <span className="text-[11px] font-normal text-slate-400"> / month</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (tier) => (
        <button
          onClick={() => handleToggleStatus(tier)}
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold border cursor-pointer transition-colors ${tier.status === 'Active'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
              : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
            }`}
          title="Click to toggle status"
        >
          {tier.status}
        </button>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (tier) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            onClick={() => handleOpenEditModal(tier)}
            className="p-1.5 text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200/80 rounded-md transition-all shadow-2xs cursor-pointer"
            title="Edit Tier"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => handleDeleteTier(tier.id, tier.totalHours)}
            className="p-1.5 text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200/80 rounded-md transition-all shadow-2xs cursor-pointer"
            title="Delete Tier"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Global DataTable with Integrated Pagination */}
      <DataTable
        columns={columns}
        data={tiers}
        keyExtractor={(tier) => tier.id}
        pageSize={5}
        pageSizeOptions={[5, 10, 20]}
        searchPlaceholder="Search duty hours or salary..."
        emptyMessage={
          <div className="py-12 text-center text-slate-400">
            <Briefcase className="w-8 h-8 mx-auto mb-2 text-slate-300" />
            <p className="text-xs font-semibold text-slate-600">No salary tiers configured</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Click the &quot;Add Job&quot; button above to create a duty hours and salary tier.
            </p>
          </div>
        }
        headerActions={
          <button
            onClick={handleOpenAddModal}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#023526] hover:bg-[#034834] rounded-lg transition-all shadow-2xs cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4 text-[#c5a880]" />
            <span>Add Job</span>
          </button>
        }
      />

      {/* ========================================================================= */}
      {/* MODAL: ADD / EDIT DUTY HOURS & SALARY                                     */}
      {/* ========================================================================= */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md flex flex-col border border-slate-200 overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50/50">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#023526] text-[#c5a880] flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-semibold text-slate-900 tracking-tight">
                  {editingId ? 'Edit Duty Hours & Salary' : 'Add Duty Hours & Salary'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {/* Total Hours */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 block">
                  Total Working Hours (Hours / Day)
                </label>
                <input
                  type="number"
                  min={1}
                  max={24}
                  step={0.5}
                  required
                  placeholder="e.g. 8 or 10"
                  value={formData.totalHours}
                  onChange={(e) =>
                    setFormData({ ...formData, totalHours: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-600 shadow-2xs"
                />
              </div>

              {/* Monthly Salary */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 block">
                  Monthly Salary Payable (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  required
                  placeholder="e.g. 22000"
                  value={formData.monthlySalary}
                  onChange={(e) =>
                    setFormData({ ...formData, monthlySalary: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-600 shadow-2xs"
                />
              </div>

              {/* Status */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 block">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) =>
                    setFormData({ ...formData, status: e.target.value as 'Active' | 'Inactive' })
                  }
                  className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-600 shadow-2xs cursor-pointer"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              {/* Modal Actions */}
              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#023526] hover:bg-[#034834] rounded-lg transition-all shadow-2xs cursor-pointer"
                >
                  {editingId ? 'Save Changes' : 'Add Tier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

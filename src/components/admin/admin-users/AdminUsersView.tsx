'use client';

import React, { useState, useEffect } from 'react';
import { useAdminUserStore } from '@/store/useAdminUserStore';
import { useToast } from '@/context/ToastContext';
import { AdminUser } from '@/types';
import Modal from '@/components/ui/Modal';
import DataTable, { Column } from '@/components/ui/DataTable';
import MetricCard, { MetricCardProps } from '@/components/ui/MetricCard';
import SmartAvatar from '@/components/ui/SmartAvatar';
import {
  ShieldCheck,
  Plus,
  Mail,
  Phone,
  Lock,
  CheckCircle2,
  Edit3,
  Users,
  Award,
  Filter,
  X,
  Check,
  RefreshCw,
  Trash2,
  MonitorSmartphone,
} from 'lucide-react';

export default function AdminUsersView() {
  const {
    adminUsers,
    counts,
    isLoading,
    isSubmitting,
    fetchAdminUsers,
    addAdminUser,
    updateAdminUser,
    toggleAdminUserStatus,
    deleteAdminUser,
  } = useAdminUserStore();
  const { toast } = useToast();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<AdminUser | null>(null);
  const [devicesModalStaff, setDevicesModalStaff] = useState<AdminUser | null>(null);
  const [devicesList, setDevicesList] = useState<any[]>([]);
  const [devicesLimit, setDevicesLimit] = useState<number>(1);
  const [deviceLimitMode, setDeviceLimitMode] = useState<'kick_oldest' | 'block_new'>('kick_oldest');
  const [devicesLoading, setDevicesLoading] = useState<boolean>(false);
  const [revokingDeviceId, setRevokingDeviceId] = useState<string | null>(null);
  const [roleFilter, setRoleFilter] = useState('All');

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    role: 'Operations Admin' as AdminUser['role'],
    status: 'Active' as AdminUser['status'],
    loginDeviceLimit: 1,
  });

  // Fetch admin users on initial mount
  useEffect(() => {
    fetchAdminUsers();
  }, [fetchAdminUsers]);

  // Metric counts derived from backend response or client roster
  const totalStaff = counts?.totalStaff ?? adminUsers.length;
  const activeStaffCount =
    counts?.activeStaffCount ?? adminUsers.filter((a) => a.status === 'Active').length;
  const superAdminCount =
    counts?.superAdminCount ?? adminUsers.filter((a) => a.role === 'Super Admin').length;
  const managersCount =
    counts?.managersCount ??
    adminUsers.filter(
      (a) =>
        a.role === 'Driver Manager' ||
        a.role === 'Valet Manager' ||
        a.role === 'Operations Admin'
    ).length;

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim()) {
      toast.error('Required Fields Missing', 'Please provide staff name and email address.');
      return;
    }

    const res = await addAdminUser(formData);
    if (res.success) {
      toast.success('Staff Member Added', `${formData.name} was added to the administrative roster.`);
      setIsAddModalOpen(false);
      setFormData({
        name: '',
        email: '',
        phone: '',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
        role: 'Operations Admin',
        status: 'Active',
        loginDeviceLimit: 1,
      });
    } else {
      toast.error('Creation Failed', res.error || 'Failed to create staff member.');
    }
  };

  const handleUpdateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;

    const res = await updateAdminUser(editingStaff.id, editingStaff);
    if (res.success) {
      toast.success('Staff Details Updated', `Changes for ${editingStaff.name} have been saved.`);
      setEditingStaff(null);
    } else {
      toast.error('Update Failed', res.error || 'Failed to update staff member.');
    }
  };

  const handleToggleStatus = async (a: AdminUser) => {
    const res = await toggleAdminUserStatus(a.id);
    if (res.success) {
      const nextStatus = res.data?.status || (a.status === 'Active' ? 'Inactive' : 'Active');
      if (nextStatus === 'Active') {
        toast.success('Staff Activated', `${a.name} is now active.`);
      } else {
        toast.warning('Staff Suspended', `Access for ${a.name} has been suspended.`);
      }
    } else {
      toast.error('Action Failed', res.error || 'Failed to update staff status.');
    }
  };

  const handleDeleteStaff = async (a: AdminUser) => {
    if (!window.confirm(`Are you sure you want to remove ${a.name} from the administrative roster?`)) {
      return;
    }

    const res = await deleteAdminUser(a.id);
    if (res.success) {
      toast.success('Staff Removed', `${a.name} was removed from the roster.`);
    } else {
      toast.error('Deletion Failed', res.error || 'Failed to delete staff member.');
    }
  };

  const rolesList: AdminUser['role'][] = [
    'Super Admin',
    'Operations Admin',
    'Finance Admin',
    'Driver Manager',
    'Valet Manager',
    'Support Staff',
  ];

  const filteredStaff = adminUsers.filter((a) => {
    return roleFilter === 'All' || a.role === roleFilter;
  });

  const getRoleBadgeStyle = (role: AdminUser['role']) => {
    switch (role) {
      case 'Super Admin':
        return 'bg-[#6366f1]/10 text-[#6366f1]';
      case 'Driver Manager':
        return 'bg-[#3b82f6]/10 text-[#3b82f6]';
      case 'Valet Manager':
        return 'bg-[#f59e0b]/10 text-[#f59e0b]';
      case 'Operations Admin':
        return 'bg-[#8b5cf6]/10 text-[#8b5cf6]';
      case 'Finance Admin':
        return 'bg-[#10b981]/10 text-[#10b981]';
      case 'Support Staff':
        return 'bg-[#06b6d4]/10 text-[#06b6d4]';
      default:
        return 'bg-[#f3f4f6] text-[#374151]';
    }
  };

  const openDevicesModal = async (staff: AdminUser) => {
    setDevicesModalStaff(staff);
    setDevicesLoading(true);
    try {
      const res = await fetch(`/api/admin/admin-users/${staff.id}/devices`);
      const json = await res.json();
      if (json.success) {
        setDevicesList(json.data?.devices || []);
        setDevicesLimit(json.data?.loginDeviceLimit || 1);
        setDeviceLimitMode(json.data?.deviceLimitMode || 'kick_oldest');
      } else {
        toast.error('Error', json.message || 'Failed to load login devices');
      }
    } catch (err: any) {
      toast.error('Error', err?.message || 'Failed to load login devices');
    } finally {
      setDevicesLoading(false);
    }
  };

  const handleRevokeDevice = async (staffId: string, deviceId?: string, all = false) => {
    setRevokingDeviceId(all ? 'ALL' : deviceId || null);
    try {
      const query = all ? 'all=true' : `deviceId=${encodeURIComponent(deviceId || '')}`;
      const res = await fetch(`/api/admin/admin-users/${staffId}/devices?${query}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (json.success) {
        setDevicesList(json.data || []);
        toast.success('Success', json.message || 'Device logged out');
      } else {
        toast.error('Error', json.message || 'Failed to log out device');
      }
    } catch (err: any) {
      toast.error('Error', err?.message || 'Failed to log out device');
    } finally {
      setRevokingDeviceId(null);
    }
  };

  const handleUpdateDeviceMode = async (staffId: string, mode: 'kick_oldest' | 'block_new') => {
    setDeviceLimitMode(mode);
    try {
      const res = await fetch(`/api/admin/admin-users/${staffId}/devices`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceLimitMode: mode }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success('Updated', `Mode set to ${mode === 'kick_oldest' ? 'Replace Oldest Session' : 'Reject New Sign-In'}`);
      } else {
        toast.error('Error', json.message || 'Failed to update mode');
      }
    } catch (err: any) {
      toast.error('Error', err?.message || 'Failed to update mode');
    }
  };

  const columns: Column<AdminUser>[] = [
    {
      key: 'name',
      header: 'Staff Member',
      className: 'min-w-[220px] whitespace-nowrap',
      render: (a) => (
        <div className="flex items-center gap-2.5">
          <SmartAvatar name={a.name} src={a.avatar} gradient="indigo" fallback="A" />
          <div className="min-w-0">
            <p className="font-medium text-[#111827] truncate">{a.name}</p>
            {a.email ? (
              <a
                href={`mailto:${a.email}`}
                className="text-xs text-[#6b7280] hover:text-[#6366f1] transition-colors block truncate"
              >
                {a.email}
              </a>
            ) : (
              <span className="text-xs text-[#6b7280]/70">No email</span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      className: 'min-w-[150px] whitespace-nowrap',
      render: (a) => (
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${getRoleBadgeStyle(a.role)}`}
        >
          {a.role}
        </span>
      ),
    },
    {
      key: 'phone',
      header: 'Phone',
      className: 'min-w-[130px] whitespace-nowrap',
      render: (a) =>
        a.phone ? (
          <a
            href={`tel:${a.phone}`}
            className="text-sm text-[#374151] hover:text-[#6366f1] tabular-nums whitespace-nowrap transition-colors"
          >
            {a.phone}
          </a>
        ) : (
          <span className="text-xs text-[#6b7280]">—</span>
        ),
    },
    {
      key: 'loginDeviceLimit',
      header: 'Device Limit',
      align: 'center',
      className: 'min-w-[120px] whitespace-nowrap',
      render: (a) => {
        const limit = a.loginDeviceLimit ?? 1;
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#f3f4f6] px-2.5 py-0.5 text-xs font-medium text-[#374151] whitespace-nowrap">
            <MonitorSmartphone className="w-3 h-3 text-[#6b7280]" />
            {limit} {limit === 1 ? 'Device' : 'Devices'}
          </span>
        );
      },
    },
    {
      key: 'lastLogin',
      header: 'Last Login',
      className: 'min-w-[130px] whitespace-nowrap',
      render: (a) => <span className="text-xs text-[#6b7280] whitespace-nowrap">{a.lastLogin}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      className: 'min-w-[100px] whitespace-nowrap',
      render: (a) => (
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${a.status === 'Active'
              ? 'bg-[#10b981]/10 text-[#10b981]'
              : 'bg-[#ef4444]/10 text-[#ef4444]'
            }`}
        >
          {a.status}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      className: 'whitespace-nowrap',
      render: (a) => (
        <div className="flex items-center justify-end gap-1 whitespace-nowrap">
          <button
            onClick={() => openDevicesModal(a)}
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#6b7280] hover:bg-[#3b82f6]/10 hover:text-[#3b82f6] transition-colors cursor-pointer"
            title="Manage Login Devices"
            aria-label="Manage devices"
          >
            <MonitorSmartphone className="h-4 w-4" />
          </button>
          <button
            onClick={() => setEditingStaff(a)}
            className="flex h-8 w-8 items-center justify-center rounded-md bg-[#3b82f6]/10 text-[#2563eb] hover:bg-[#3b82f6]/20 transition-colors cursor-pointer"
            title="Edit Staff Member Details"
            aria-label="Edit staff"
          >
            <Edit3 className="h-4 w-4" />
          </button>
          <button
            onClick={() => handleDeleteStaff(a)}
            className="flex h-8 w-8 items-center justify-center rounded-md bg-[#ef4444]/10 text-[#dc2626] hover:bg-[#ef4444]/20 transition-colors cursor-pointer"
            title="Delete Staff Account"
            aria-label="Delete staff"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  const statCards: MetricCardProps[] = [
    {
      label: 'Total Staff Roster',
      value: totalStaff,
      icon: Users,
      accentColor: 'indigo',
      valueColor: 'text-[#111827]',
      active: roleFilter === 'All',
      onClick: () => setRoleFilter('All'),
    },
    {
      label: 'Super Administrators',
      value: superAdminCount,
      icon: ShieldCheck,
      accentColor: 'emerald',
      valueColor: 'text-[#111827]',
      active: roleFilter === 'Super Admin',
      onClick: () => setRoleFilter(roleFilter === 'Super Admin' ? 'All' : 'Super Admin'),
    },
    {
      label: 'Operations & Fleet Managers',
      value: managersCount,
      icon: Award,
      accentColor: 'blue',
      valueColor: 'text-[#111827]',
    },
    {
      label: 'Active Accounts',
      value: activeStaffCount,
      icon: CheckCircle2,
      accentColor: 'emerald',
      valueColor: 'text-[#111827]',
    },
  ];

  return (
    <div className="space-y-6 pb-10">
      {/* Staff Statistics Cards - Global MetricCards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <MetricCard key={card.label} {...card} />
        ))}
      </div>

      {/* DataTable Roster */}
      <div className="space-y-4">
        <DataTable
          columns={columns}
          data={filteredStaff}
          keyExtractor={(a) => a.id}
          pageSize={6}
          isLoading={isLoading}
          searchPlaceholder="Search staff name, email, role, or phone..."
          searchFilterKeys={['name', 'email', 'phone', 'role']}
          headerActions={
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => fetchAdminUsers()}
                disabled={isLoading}
                className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer shadow-2xs"
                title="Refresh staff roster"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-primary' : ''}`} />
              </button>

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                  <Filter className="w-3.5 h-3.5" /> Filter Role:
                </span>
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-1.5 font-medium text-slate-800 focus:outline-none focus:border-slate-300 shadow-2xs cursor-pointer"
                >
                  <option value="All">All Roles</option>
                  {rolesList.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={() => setIsAddModalOpen(true)}
                className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-lg font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm hover:shadow active:scale-95 shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add Staff Member
              </button>
            </div>
          }
        />
      </div>

      {/* 1. Add Staff Member Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add New Staff Member"
        subtitle="Create an administrative or staff user account with assigned operational role"
        icon={Users}
        maxWidth="lg"
      >
        <form onSubmit={handleCreateStaff} className="space-y-3">
          <div>
            <label className="block text-slate-700 font-semibold text-xs mb-1">Full Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Ananya Roy"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full p-2 border border-slate-200 rounded-lg text-slate-800 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-700 font-semibold text-xs mb-1">Email Address</label>
              <input
                type="email"
                required
                placeholder="staff@drivervalet.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full p-2 border border-slate-200 rounded-lg text-slate-800 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-semibold text-xs mb-1">Phone Number</label>
              <input
                type="text"
                required
                placeholder="+91 98000 00000"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full p-2 border border-slate-200 rounded-lg text-slate-800 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-700 font-semibold text-xs mb-1">Assigned Operational Role</label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value as AdminUser['role'] })}
                className="w-full p-2 border border-slate-200 rounded-lg text-slate-800 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-primary font-semibold"
              >
                {rolesList.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-700 font-semibold text-xs mb-1">Account Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as AdminUser['status'] })}
                className="w-full p-2 border border-slate-200 rounded-lg text-slate-800 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-primary font-semibold"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-700 font-semibold text-xs mb-1">
              Login Device Limit
            </label>
            <div className="relative">
              <MonitorSmartphone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="number"
                min={1}
                max={20}
                required
                value={formData.loginDeviceLimit}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    loginDeviceLimit: Math.max(1, Math.min(20, Number(e.target.value) || 1)),
                  })
                }
                className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg text-slate-800 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-primary font-semibold"
              />
            </div>
            <p className="text-[10px] text-slate-500 mt-1">
              Maximum simultaneous active sessions allowed for this staff account (1–20).
            </p>
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="px-3.5 py-1.5 border border-slate-200 rounded-lg text-slate-600 font-semibold text-xs hover:bg-slate-100 hover:text-slate-900 transition-all flex items-center gap-1.5 shadow-2xs active:scale-95 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-1.5 bg-primary hover:bg-primary-hover text-white font-bold rounded-lg text-xs shadow-sm hover:shadow transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Creating...
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" /> Create Staff Member
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* 2. Edit Staff Member Modal */}
      {editingStaff && (
        <Modal
          isOpen={!!editingStaff}
          onClose={() => setEditingStaff(null)}
          title={`Edit Staff: ${editingStaff.name}`}
          subtitle="Modify contact information and assigned administrative role"
          icon={Edit3}
          maxWidth="md"
        >
          <form onSubmit={handleUpdateStaff} className="space-y-3">
            <div>
              <label className="block text-slate-700 font-semibold text-xs mb-1">Full Name</label>
              <input
                type="text"
                required
                value={editingStaff.name}
                onChange={(e) => setEditingStaff({ ...editingStaff, name: e.target.value })}
                className="w-full p-2 border border-slate-200 rounded-lg text-slate-800 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-700 font-semibold text-xs mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={editingStaff.email}
                  onChange={(e) => setEditingStaff({ ...editingStaff, email: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-lg text-slate-800 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold text-xs mb-1">Phone Number</label>
                <input
                  type="text"
                  required
                  value={editingStaff.phone}
                  onChange={(e) => setEditingStaff({ ...editingStaff, phone: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-lg text-slate-800 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-700 font-semibold text-xs mb-1">Assigned Operational Role</label>
                <select
                  value={editingStaff.role}
                  onChange={(e) =>
                    setEditingStaff({ ...editingStaff, role: e.target.value as AdminUser['role'] })
                  }
                  className="w-full p-2 border border-slate-200 rounded-lg text-slate-800 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-primary font-semibold"
                >
                  {rolesList.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold text-xs mb-1">Login Device Limit</label>
                <div className="relative">
                  <MonitorSmartphone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="number"
                    min={1}
                    max={20}
                    required
                    value={editingStaff.loginDeviceLimit ?? 1}
                    onChange={(e) =>
                      setEditingStaff({
                        ...editingStaff,
                        loginDeviceLimit: Math.max(1, Math.min(20, Number(e.target.value) || 1)),
                      })
                    }
                    className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg text-slate-800 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-primary font-semibold"
                  />
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingStaff(null)}
                className="px-3.5 py-1.5 border border-slate-200 rounded-lg text-slate-600 font-semibold text-xs hover:bg-slate-100 hover:text-slate-900 transition-all flex items-center gap-1.5 shadow-2xs active:scale-95 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-1.5 bg-primary hover:bg-primary-hover text-white font-bold rounded-lg text-xs shadow-sm hover:shadow transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Saving...
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" /> Save Staff Changes
                  </>
                )}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Login Devices Management Modal (Hotstar / Amazon style) */}
      {devicesModalStaff && (
        <Modal
          isOpen={!!devicesModalStaff}
          onClose={() => setDevicesModalStaff(null)}
          title={`Login Devices — ${devicesModalStaff.name}`}
          subtitle="Manage active login sessions and device limit policy"
          icon={MonitorSmartphone}
          maxWidth="2xl"
        >
          <div className="space-y-5">
            {/* Top Policy & Summary Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-center justify-between">
                <div>
                  <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-600 block">
                    Active Sessions
                  </span>
                  <div className="text-lg font-bold text-slate-900 mt-0.5">
                    {devicesList.filter((d) => d.isActive).length}{' '}
                    <span className="text-xs font-semibold text-slate-600">
                      / {devicesLimit} allowed
                    </span>
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-sky-100 text-sky-700 border border-sky-200">
                  <MonitorSmartphone className="w-4 h-4" />
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-col justify-center">
                <label className="text-[10.5px] font-bold uppercase tracking-wider text-slate-600 block mb-1.5">
                  When Device Limit Reached
                </label>
                <select
                  value={deviceLimitMode}
                  onChange={(e) =>
                    handleUpdateDeviceMode(
                      devicesModalStaff.id,
                      e.target.value as 'kick_oldest' | 'block_new'
                    )
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-bold bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-slate-400 cursor-pointer"
                >
                  <option value="kick_oldest">Replace Oldest Session</option>
                  <option value="block_new">Reject New Sign-In</option>
                </select>
              </div>
            </div>

            {/* Devices List Header */}
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                Registered Devices ({devicesList.length})
              </h4>
              {devicesList.some((d) => d.isActive) && (
                <button
                  type="button"
                  disabled={revokingDeviceId === 'ALL'}
                  onClick={() => handleRevokeDevice(devicesModalStaff.id, undefined, true)}
                  className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg transition-all cursor-pointer disabled:opacity-50 shadow-2xs active:scale-95"
                >
                  {revokingDeviceId === 'ALL' ? 'Logging out...' : 'Log Out All Devices'}
                </button>
              )}
            </div>

            {devicesLoading ? (
              <div className="py-10 text-center text-xs font-semibold text-slate-600 flex items-center justify-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin text-primary" /> Loading devices...
              </div>
            ) : devicesList.length === 0 ? (
              <div className="py-10 text-center text-xs font-medium text-slate-600 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                No login devices recorded yet for this admin user.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {devicesList.map((device: any, idx: number) => (
                  <div
                    key={device.deviceId || idx}
                    className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border transition-all ${
                      device.isActive
                        ? 'bg-white border-slate-200 shadow-2xs'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`p-2 rounded-lg shrink-0 mt-0.5 ${
                          device.isActive
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}
                      >
                        <MonitorSmartphone className="w-4 h-4" />
                      </div>
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[13px] font-bold text-slate-900 truncate">
                            {device.deviceName || 'Unknown Device'}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${
                              device.isActive
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-slate-100 text-slate-700 border-slate-300'
                            }`}
                          >
                            {device.isActive ? 'Active' : 'Logged Out'}
                          </span>
                        </div>
                        <div className="text-xs font-medium text-slate-700 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span>IP: <span className="font-mono font-semibold text-slate-900">{device.ipAddress || 'Unknown'}</span></span>
                          <span className="text-slate-400">•</span>
                          <span>
                            Last active:{' '}
                            <span className="font-semibold text-slate-800">
                              {device.lastActiveAt
                                ? new Date(device.lastActiveAt).toLocaleString()
                                : 'N/A'}
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>

                    {device.isActive && (
                      <button
                        type="button"
                        disabled={revokingDeviceId === device.deviceId}
                        onClick={() => handleRevokeDevice(devicesModalStaff.id, device.deviceId)}
                        className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer disabled:opacity-50 shrink-0 shadow-2xs active:scale-95"
                      >
                        {revokingDeviceId === device.deviceId ? 'Removing...' : 'Log Out'}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}

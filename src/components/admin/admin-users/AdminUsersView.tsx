'use client';

import React, { useState, useEffect } from 'react';
import { useAdminUserStore } from '@/store/useAdminUserStore';
import { useToast } from '@/context/ToastContext';
import { AdminUser } from '@/types';
import Modal from '@/components/ui/Modal';
import DataTable, { Column } from '@/components/ui/DataTable';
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
        return {
          badge: 'bg-emerald-100 text-emerald-900 border-emerald-300 font-extrabold',
          dot: 'bg-emerald-600',
        };
      case 'Driver Manager':
        return {
          badge: 'bg-sky-100 text-sky-900 border-sky-300 font-bold',
          dot: 'bg-sky-600',
        };
      case 'Valet Manager':
        return {
          badge: 'bg-amber-100 text-amber-900 border-amber-300 font-bold',
          dot: 'bg-amber-600',
        };
      case 'Operations Admin':
        return {
          badge: 'bg-indigo-100 text-indigo-900 border-indigo-300 font-bold',
          dot: 'bg-indigo-600',
        };
      case 'Finance Admin':
        return {
          badge: 'bg-purple-100 text-purple-900 border-purple-300 font-bold',
          dot: 'bg-purple-600',
        };
      case 'Support Staff':
        return {
          badge: 'bg-teal-100 text-teal-900 border-teal-300 font-bold',
          dot: 'bg-teal-600',
        };
      default:
        return {
          badge: 'bg-cyan-100 text-cyan-900 border-cyan-300 font-semibold',
          dot: 'bg-cyan-600',
        };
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
        toast.success('Updated', `Mode set to ${mode === 'kick_oldest' ? 'Kick Oldest Device' : 'Block New Login'}`);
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
      header: 'Staff Member Profile',
      className: 'min-w-[200px]',
      render: (a) => (
        <div className="flex items-center gap-3">
          <img
            src={a.avatar}
            alt={a.name}
            className="w-9 h-9 rounded-full object-cover ring-2 ring-emerald-100 shrink-0"
          />
          <div>
            <div className="font-bold text-slate-900">{a.name}</div>
            <div className="text-[10px] text-slate-400 font-medium">{a.email}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Assigned Role',
      render: (a) => {
        const style = getRoleBadgeStyle(a.role);
        return (
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] border shadow-2xs ${style.badge}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${style.dot}`} />
            {a.role}
          </span>
        );
      },
    },
    {
      key: 'phone',
      header: 'Phone Contact',
      render: (a) => <span className="font-medium text-slate-700">{a.phone}</span>,
    },
    {
      key: 'loginDeviceLimit',
      header: 'Device Limit',
      align: 'center',
      render: (a) => {
        const limit = a.loginDeviceLimit ?? 1;
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 text-[10.5px] font-semibold">
            <MonitorSmartphone className="w-3 h-3 text-slate-500" />
            {limit} {limit === 1 ? 'Device' : 'Devices'}
          </span>
        );
      },
    },
    {
      key: 'lastLogin',
      header: 'Last Dashboard Login',
      render: (a) => <span className="text-slate-500 font-medium">{a.lastLogin}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (a) => (
        <span
          className={`px-2 py-0.5 rounded text-[10px] font-bold ${a.status === 'Active'
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-rose-50 text-rose-700 border border-rose-200'
            }`}
        >
          {a.status}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'center',
      render: (a) => (
        <div className="flex items-center justify-center gap-1.5">
          <button
            onClick={() => openDevicesModal(a)}
            className="p-1.5 bg-sky-50 hover:bg-sky-600 text-sky-600 hover:text-white rounded-md border border-sky-200 hover:border-sky-600 transition-all shadow-2xs active:scale-95 cursor-pointer"
            title="Manage Login Devices"
          >
            <MonitorSmartphone className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setEditingStaff(a)}
            className="p-1.5 bg-primary-light hover:bg-primary text-primary hover:text-white rounded-md border border-primary/20 hover:border-primary transition-all shadow-2xs active:scale-95 cursor-pointer"
            title="Edit Staff Member Details"
          >
            <Edit3 className="w-3.5 h-3.5" />
          </button>
          {/* <button
            onClick={() => handleToggleStatus(a)}
            className={`px-2 py-1 text-[10px] font-bold rounded border transition-colors cursor-pointer ${
              a.status === 'Active'
                ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
            }`}
          >
            {a.status === 'Active' ? 'Deactivate' : 'Activate'}
          </button> */}
          <button
            onClick={() => handleDeleteStaff(a)}
            className="p-1.5 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white rounded-md border border-rose-200 hover:border-rose-600 transition-all shadow-2xs active:scale-95 cursor-pointer"
            title="Delete Staff Account"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 pb-10">
      {/* Staff Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Staff Roster */}
        <div className="card-white p-4 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 block">
              Total Staff Roster
            </span>
            <div className="p-1.5 rounded-lg bg-slate-100 text-slate-600">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-bold text-slate-900 mt-1">{totalStaff} Members</div>
          <span className="text-[10px] text-emerald-600 font-semibold block">
            {activeStaffCount} Active Accounts
          </span>
        </div>

        {/* Super Administrators */}
        <div className="card-white p-4 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 block">
              Super Administrators
            </span>
            <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-bold text-emerald-700 mt-1">{superAdminCount} Super Admins</div>
          <span className="text-[10px] text-slate-500 font-medium block">Full system access control</span>
        </div>

        {/* Operations & Fleet Managers */}
        <div className="card-white p-4 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 block">
              Operations & Fleet Managers
            </span>
            <div className="p-1.5 rounded-lg bg-sky-50 text-sky-700">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-bold text-sky-700 mt-1">{managersCount} Managers</div>
          <span className="text-[10px] text-slate-500 font-medium block">Driver & Valet operational Leads</span>
        </div>

        {/* Security Status */}
        <div className="card-white p-4 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 block">
              Security Status
            </span>
            <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
              <Lock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-bold text-emerald-600 flex items-center gap-1.5 mt-1">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>100% Verified</span>
          </div>
          <span className="text-[10px] text-slate-500 font-medium block">2FA & Role-Based Access Enabled</span>
        </div>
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
                  className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-1.5 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary shadow-2xs"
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
          maxWidth="2xl"
        >
          <div className="p-5 space-y-5">
            {/* Top Policy & Summary Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Active Sessions
                  </span>
                  <div className="text-base font-bold text-slate-800 mt-0.5">
                    {devicesList.filter((d) => d.isActive).length}{' '}
                    <span className="text-xs font-medium text-slate-500">
                      / {devicesLimit} allowed
                    </span>
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-sky-100/80 text-sky-600">
                  <MonitorSmartphone className="w-4 h-4" />
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-col justify-center">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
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
                  className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-slate-700 focus:outline-none focus:border-primary cursor-pointer"
                >
                  <option value="kick_oldest">Kick Oldest Device (Hotstar Style)</option>
                  <option value="block_new">Block New Login (Strict)</option>
                </select>
              </div>
            </div>

            {/* Devices List Header */}
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Registered Devices ({devicesList.length})
              </h4>
              {devicesList.some((d) => d.isActive) && (
                <button
                  type="button"
                  disabled={revokingDeviceId === 'ALL'}
                  onClick={() => handleRevokeDevice(devicesModalStaff.id, undefined, true)}
                  className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold rounded-lg transition-colors cursor-pointer disabled:opacity-50 shadow-2xs"
                >
                  {revokingDeviceId === 'ALL' ? 'Logging out...' : 'Log Out All Devices'}
                </button>
              )}
            </div>

            {devicesLoading ? (
              <div className="py-10 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin" /> Loading devices...
              </div>
            ) : devicesList.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400 bg-slate-50/60 rounded-xl border border-dashed border-slate-200">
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
                        : 'bg-slate-50/70 border-slate-100 opacity-75'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`p-2 rounded-lg shrink-0 mt-0.5 ${
                          device.isActive
                            ? 'bg-emerald-50 text-emerald-600 border border-emerald-200/70'
                            : 'bg-slate-100 text-slate-400 border border-slate-200'
                        }`}
                      >
                        <MonitorSmartphone className="w-4 h-4" />
                      </div>
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-slate-800 truncate">
                            {device.deviceName || 'Unknown Device'}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              device.isActive
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-500 border border-slate-200'
                            }`}
                          >
                            {device.isActive ? 'Active' : 'Logged Out'}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span>IP: {device.ipAddress || 'Unknown'}</span>
                          <span>•</span>
                          <span>
                            Last active:{' '}
                            {device.lastActiveAt
                              ? new Date(device.lastActiveAt).toLocaleString()
                              : 'N/A'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {device.isActive && (
                      <button
                        type="button"
                        disabled={revokingDeviceId === device.deviceId}
                        onClick={() => handleRevokeDevice(devicesModalStaff.id, device.deviceId)}
                        className="px-3 py-1.5 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 hover:border-rose-600 rounded-lg text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50 shrink-0"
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

'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { MonitorSmartphone, RefreshCw, LogOut, Shield, Filter, Mail } from 'lucide-react';
import { useToast } from '@/context/ToastContext';
import DataTable, { Column } from '@/components/ui/DataTable';
import MetricCard, { MetricCardProps } from '@/components/ui/MetricCard';

interface GlobalDeviceItem {
  adminId: string;
  adminName: string;
  adminEmail: string;
  adminRole: string;
  loginDeviceLimit: number;
  deviceLimitMode: 'kick_oldest' | 'block_new';
  deviceId: string;
  deviceName: string;
  browser?: string;
  os?: string;
  ipAddress: string;
  loggedInAt: string;
  lastActiveAt: string;
  isActive: boolean;
}

export default function LoginDevicesView() {
  const { toast } = useToast();
  const [devices, setDevices] = useState<GlobalDeviceItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'logged_out'>('all');
  const [revokingKey, setRevokingKey] = useState<string | null>(null);

  const fetchDevices = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/admin/login-devices');
      const json = await res.json();
      if (json.success) {
        setDevices(json.data?.devices || []);
      } else {
        toast.error('Error', json.message || 'Failed to load login devices');
      }
    } catch (err: any) {
      toast.error('Error', err?.message || 'Failed to load login devices');
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchDevices();
  }, [fetchDevices]);

  const handleRevoke = async (adminId: string, deviceId: string) => {
    const key = `${adminId}-${deviceId}`;
    setRevokingKey(key);
    try {
      const res = await fetch(
        `/api/admin/admin-users/${adminId}/devices?deviceId=${encodeURIComponent(deviceId)}`,
        { method: 'DELETE' }
      );
      const json = await res.json();
      if (json.success) {
        toast.success('Success', json.message || 'Device logged out');
        fetchDevices();
      } else {
        toast.error('Error', json.message || 'Failed to log out device');
      }
    } catch (err: any) {
      toast.error('Error', err?.message || 'Failed to log out device');
    } finally {
      setRevokingKey(null);
    }
  };

  const filtered = devices.filter((d) => {
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && d.isActive) ||
      (statusFilter === 'logged_out' && !d.isActive);
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      d.adminName?.toLowerCase().includes(q) ||
      d.adminEmail?.toLowerCase().includes(q) ||
      d.deviceName?.toLowerCase().includes(q) ||
      d.ipAddress?.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const activeCount = devices.filter((d) => d.isActive).length;
  const loggedOutCount = devices.length - activeCount;

  const statCards: MetricCardProps[] = [
    {
      label: 'Total Recorded Devices',
      value: devices.length,
      icon: MonitorSmartphone,
      accentColor: 'indigo',
      valueColor: 'text-[#111827]',
      active: statusFilter === 'all',
      onClick: () => setStatusFilter('all'),
    },
    {
      label: 'Active Sessions',
      value: activeCount,
      icon: Shield,
      accentColor: 'emerald',
      valueColor: 'text-[#111827]',
      active: statusFilter === 'active',
      onClick: () => setStatusFilter(statusFilter === 'active' ? 'all' : 'active'),
    },
    {
      label: 'Logged Out Sessions',
      value: loggedOutCount,
      icon: LogOut,
      accentColor: 'rose',
      valueColor: 'text-[#111827]',
      active: statusFilter === 'logged_out',
      onClick: () => setStatusFilter(statusFilter === 'logged_out' ? 'all' : 'logged_out'),
    },
  ];

  const columns: Column<GlobalDeviceItem>[] = [
    {
      key: 'adminName',
      header: 'Admin User',
      className: 'min-w-[200px] whitespace-nowrap',
      render: (item) => (
        <div>
          <p className="font-medium text-[#111827]">{item.adminName}</p>
          {item.adminEmail ? (
            <a
              href={`mailto:${item.adminEmail}`}
              className="text-xs text-[#6b7280] hover:text-[#6366f1] transition-colors"
            >
              {item.adminEmail}
            </a>
          ) : (
            <span className="text-xs text-[#6b7280]/70">No email</span>
          )}
        </div>
      ),
    },
    {
      key: 'deviceName',
      header: 'Device',
      className: 'min-w-[170px] whitespace-nowrap',
      render: (item) => (
        <div className="flex items-center gap-2 font-medium text-[#111827]">
          <MonitorSmartphone className="w-4 h-4 text-[#6b7280] shrink-0" />
          <span>{item.deviceName || 'Unknown Device'}</span>
        </div>
      ),
    },
    {
      key: 'ipAddress',
      header: 'IP Address',
      className: 'min-w-[130px] whitespace-nowrap',
      render: (item) => (
        <span className="text-[#6b7280] font-mono text-xs whitespace-nowrap">
          {item.ipAddress || 'Unknown'}
        </span>
      ),
    },
    {
      key: 'lastActiveAt',
      header: 'Last Active',
      className: 'min-w-[160px] whitespace-nowrap',
      render: (item) => (
        <span className="text-xs text-[#6b7280] whitespace-nowrap">
          {item.lastActiveAt ? new Date(item.lastActiveAt).toLocaleString() : 'N/A'}
        </span>
      ),
    },
    {
      key: 'policy',
      header: 'Policy',
      className: 'min-w-[130px] whitespace-nowrap',
      render: (item) => (
        <span className="inline-flex items-center rounded-full bg-[#f3f4f6] px-2.5 py-0.5 text-xs font-medium text-[#374151] whitespace-nowrap">
          {item.deviceLimitMode === 'block_new' ? 'Strict Block' : 'Kick Oldest'} ({item.loginDeviceLimit})
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      className: 'min-w-[115px] whitespace-nowrap',
      render: (item) => (
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${
            item.isActive
              ? 'bg-[#10b981]/10 text-[#10b981]'
              : 'bg-[#f3f4f6] text-[#6b7280]'
          }`}
        >
          {item.isActive ? 'Active' : 'Logged Out'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      className: 'whitespace-nowrap',
      render: (item) => {
        const key = `${item.adminId}-${item.deviceId}`;
        return item.isActive ? (
          <button
            type="button"
            disabled={revokingKey === key}
            onClick={() => handleRevoke(item.adminId, item.deviceId)}
            className="px-2.5 py-1 bg-[#ef4444]/10 hover:bg-[#ef4444]/20 text-[#ef4444] rounded-md text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            {revokingKey === key ? 'Removing...' : 'Log Out'}
          </button>
        ) : (
          <span className="text-xs text-[#6b7280]">—</span>
        );
      },
    },
  ];

  return (
    <div className="space-y-6 pb-10">
      {/* Global MetricCards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {statCards.map((card) => (
          <MetricCard key={card.label} {...card} />
        ))}
      </div>

      {/* Global DataTable */}
      <DataTable<GlobalDeviceItem>
        columns={columns}
        data={filtered}
        keyExtractor={(item) => `${item.adminId}-${item.deviceId}-${item.loggedInAt || ''}`}
        pageSize={8}
        pageSizeOptions={[8, 15, 30]}
        isLoading={isLoading}
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search by admin name, email, device, or IP..."
        emptyMessage="No login devices found matching your filters."
        headerActions={
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <Filter className="w-3.5 h-3.5" /> Status:
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-slate-300 shadow-2xs cursor-pointer"
            >
              <option value="all">All Sessions</option>
              <option value="active">Active Only</option>
              <option value="logged_out">Logged Out Only</option>
            </select>

            <button
              type="button"
              onClick={fetchDevices}
              disabled={isLoading}
              className="p-2 bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 border border-slate-200 rounded-lg transition-colors cursor-pointer shadow-2xs disabled:opacity-50"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-primary' : ''}`} />
            </button>
          </div>
        }
      />
    </div>
  );
}

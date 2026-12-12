'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { MonitorSmartphone, RefreshCw, Search, LogOut, Shield } from 'lucide-react';
import { useToast } from '@/context/ToastContext';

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

  return (
    <div className="space-y-6 pb-10">
      {/* Top Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card-white p-4 flex items-center justify-between">
          <div>
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 block">
              Total Recorded Devices
            </span>
            <p className="text-2xl font-bold text-slate-900 mt-1">{devices.length}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-100 text-slate-600">
            <MonitorSmartphone className="w-5 h-5" />
          </div>
        </div>

        <div className="card-white p-4 flex items-center justify-between">
          <div>
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 block">
              Active Sessions
            </span>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{activeCount}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
            <Shield className="w-5 h-5" />
          </div>
        </div>

        <div className="card-white p-4 flex items-center justify-between">
          <div>
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 block">
              Logged Out Sessions
            </span>
            <p className="text-2xl font-bold text-slate-500 mt-1">{devices.length - activeCount}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-100 text-slate-500">
            <LogOut className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filters & Table */}
      <div className="card-white p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by admin name, email, device, or IP..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-primary"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-primary cursor-pointer"
            >
              <option value="all">All Sessions</option>
              <option value="active">Active Only</option>
              <option value="logged_out">Logged Out Only</option>
            </select>

            <button
              type="button"
              onClick={fetchDevices}
              className="p-2 bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-lg transition-colors cursor-pointer"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="py-12 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin" /> Loading global login devices...
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
            No login devices found matching your filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-3">Admin User</th>
                  <th className="py-3 px-3">Device</th>
                  <th className="py-3 px-3">IP Address</th>
                  <th className="py-3 px-3">Last Active</th>
                  <th className="py-3 px-3">Policy</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((item, idx) => {
                  const key = `${item.adminId}-${item.deviceId}`;
                  return (
                    <tr key={`${key}-${idx}`} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-800">{item.adminName}</div>
                        <div className="text-[11px] text-slate-400">{item.adminEmail}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2 font-semibold text-slate-700">
                          <MonitorSmartphone className="w-4 h-4 text-slate-400 shrink-0" />
                          <span>{item.deviceName}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-600 font-mono text-[11px]">
                        {item.ipAddress}
                      </td>
                      <td className="py-3 px-3 text-slate-500 text-[11px]">
                        {item.lastActiveAt
                          ? new Date(item.lastActiveAt).toLocaleString()
                          : 'N/A'}
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                          {item.deviceLimitMode === 'block_new' ? 'Strict Block' : 'Kick Oldest'} ({item.loginDeviceLimit})
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            item.isActive
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-500 border border-slate-200'
                          }`}
                        >
                          {item.isActive ? 'Active' : 'Logged Out'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        {item.isActive && (
                          <button
                            type="button"
                            disabled={revokingKey === key}
                            onClick={() => handleRevoke(item.adminId, item.deviceId)}
                            className="px-2.5 py-1 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 hover:border-rose-600 rounded-md text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {revokingKey === key ? 'Removing...' : 'Log Out'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

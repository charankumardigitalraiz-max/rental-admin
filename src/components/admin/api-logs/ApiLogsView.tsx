'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import {
  Activity,
  Search,
  Trash2,
  Pause,
  Play,
  RefreshCw,
} from 'lucide-react';
import { useToast } from '@/context/ToastContext';

interface ApiLogItem {
  _id: string;
  method: string;
  path: string;
  statusCode: number;
  durationMs: number;
  ip: string;
  userAgent: string;
  actorType: string;
  actorId?: string;
  errorMessage?: string;
  createdAt: string;
}

export default function ApiLogsView() {
  const { toast } = useToast();
  const [logs, setLogs] = useState<ApiLogItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLive, setIsLive] = useState(true);
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  const fetchLogs = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({ limit: '100' });
      if (methodFilter !== 'ALL') params.set('method', methodFilter);
      if (statusFilter) params.set('statusGroup', statusFilter);
      if (search.trim()) params.set('search', search.trim());

      const res = await fetch(`/api/admin/api-logs?${params.toString()}`);
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setLogs(json.data);
      }
    } catch {
      // ignore
    } finally {
      setIsLoading(false);
    }
  }, [methodFilter, statusFilter, search]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  useEffect(() => {
    if (!isLive) return;
    const socket: Socket = io({ transports: ['websocket', 'polling'] });

    socket.on('new_api_log', (entry: ApiLogItem) => {
      if (methodFilter !== 'ALL' && entry.method !== methodFilter) return;
      if (statusFilter === '2xx' && (entry.statusCode < 200 || entry.statusCode >= 300)) return;
      if (statusFilter === '4xx' && (entry.statusCode < 400 || entry.statusCode >= 500)) return;
      if (statusFilter === '5xx' && entry.statusCode < 500) return;
      if (
        search.trim() &&
        !entry.path.toLowerCase().includes(search.trim().toLowerCase()) &&
        !entry.ip.toLowerCase().includes(search.trim().toLowerCase())
      ) {
        return;
      }

      setLogs((prev) => [entry, ...prev].slice(0, 200));
    });

    return () => {
      socket.disconnect();
    };
  }, [isLive, methodFilter, statusFilter, search]);

  const handleClear = async () => {
    try {
      const res = await fetch('/api/admin/api-logs', { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        setLogs([]);
        toast.success('Cleared', 'All API logs cleared');
      }
    } catch {
      toast.error('Error', 'Failed to clear logs');
    }
  };

  const getMethodBadge = (method: string) => {
    switch (method) {
      case 'GET':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'POST':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'PUT':
      case 'PATCH':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'DELETE':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getStatusBadge = (code: number) => {
    if (code >= 500) return 'bg-rose-50 text-rose-700 border-rose-200';
    if (code >= 400) return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  };

  return (
    <div className="w-full space-y-5">
      {/* Controls */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search path or IP..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-primary"
            />
          </div>

          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-primary cursor-pointer"
          >
            <option value="ALL">All Methods</option>
            <option value="GET">GET</option>
            <option value="POST">POST</option>
            <option value="PUT">PUT</option>
            <option value="PATCH">PATCH</option>
            <option value="DELETE">DELETE</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-primary cursor-pointer"
          >
            <option value="">All Status</option>
            <option value="2xx">2xx Success</option>
            <option value="4xx">4xx Client Error</option>
            <option value="5xx">5xx Server Error</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsLive(!isLive)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border transition cursor-pointer ${
              isLive
                ? 'bg-primary-light text-primary border-primary/20'
                : 'bg-slate-100 text-slate-600 border-slate-200'
            }`}
          >
            {isLive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isLive ? 'Live' : 'Paused'}
          </button>

          <button
            type="button"
            onClick={fetchLogs}
            className="p-2 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer"
            title="Reload"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-xl transition cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Endpoint</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">IP</th>
                <th className="px-4 py-3">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                    <Activity className="w-6 h-6 mx-auto mb-2 opacity-40" />
                    No API logs recorded yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-50/60 transition">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`px-2 py-0.5 rounded-md border font-mono text-[11px] font-medium ${getMethodBadge(log.method)}`}>
                        {log.method}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-800 max-w-md truncate">
                      {log.path}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`px-2 py-0.5 rounded-md border font-mono text-[11px] font-medium ${getStatusBadge(log.statusCode)}`}>
                        {log.statusCode}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                      {log.durationMs}ms
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap capitalize text-slate-600">
                      {log.actorType || 'guest'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap font-mono text-slate-500">
                      {log.ip || '-'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-500">
                      {new Date(log.createdAt).toLocaleTimeString('en-IN')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

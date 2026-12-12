'use client';

import React, { useEffect, useState } from 'react';
import {
  Mail,
  Save,
  RefreshCw,
  Eye,
  EyeOff,
  Server,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Send,
} from 'lucide-react';
import { useToast } from '@/context/ToastContext';

export default function EmailSettingView() {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showMapKey, setShowMapKey] = useState(false);

  const [form, setForm] = useState({
    smtpHost: '',
    smtpPort: 587,
    encryption: 'tls' as 'tls' | 'ssl' | 'none',
    smtpUser: '',
    smtpPassword: '',
    fromName: 'DrivePulse',
    fromEmail: '',
    googleMapKey: '',
    isEnabled: true,
  });

  useEffect(() => {
    const fetchSettings = async () => {
      setIsLoading(true);
      try {
        const res = await fetch('/api/admin/email-setting');
        const json = await res.json();
        if (json.success && json.data) {
          setForm({
            smtpHost: json.data.smtpHost || '',
            smtpPort: json.data.smtpPort || 587,
            encryption: json.data.encryption || 'tls',
            smtpUser: json.data.smtpUser || '',
            smtpPassword: json.data.smtpPassword || '',
            fromName: json.data.fromName || 'DrivePulse',
            fromEmail: json.data.fromEmail || '',
            googleMapKey: json.data.googleMapKey || '',
            isEnabled: json.data.isEnabled !== false,
          });
        }
      } catch (err: any) {
        toast.error('Error', err?.message || 'Failed to load email settings');
      } finally {
        setIsLoading(false);
      }
    };
    fetchSettings();
  }, [toast]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await fetch('/api/admin/email-setting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (json.success) {
        toast.success('Saved', json.message || 'Email settings updated');
      } else {
        toast.error('Error', json.message || 'Failed to save email settings');
      }
    } catch (err: any) {
      toast.error('Error', err?.message || 'Failed to save email settings');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-xs text-slate-500 gap-2.5">
        <RefreshCw className="w-5 h-5 animate-spin text-primary" />
        <span>Loading email settings...</span>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6 pb-12">
      {/* Top Status Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card-white p-4 flex items-center justify-between">
          <div>
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 block">
              SMTP Service
            </span>
            <p className="text-sm font-bold text-slate-800 mt-1 flex items-center gap-1.5">
              {form.isEnabled ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span className="text-emerald-700">Active & Enabled</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  <span className="text-amber-700">Disabled</span>
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setForm((p) => ({ ...p, isEnabled: !p.isEnabled }))}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
              form.isEnabled ? 'bg-emerald-600' : 'bg-slate-300'
            }`}
            aria-label="Toggle Email Service"
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                form.isEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="card-white p-4 flex items-center justify-between">
          <div>
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 block">
              SMTP Port & Security
            </span>
            <p className="text-sm font-bold text-slate-800 mt-1">
              Port {form.smtpPort} ({form.encryption.toUpperCase()})
            </p>
          </div>
          <div className="p-2 rounded-xl bg-sky-50 text-sky-600">
            <Server className="w-4 h-4" />
          </div>
        </div>

        <div className="card-white p-4 flex items-center justify-between">
          <div className="min-w-0 pr-2">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 block">
              Sender Identity
            </span>
            <p className="text-sm font-bold text-slate-800 mt-1 truncate">
              {form.fromName || 'DrivePulse'}
            </p>
          </div>
          <div className="p-2 rounded-xl bg-slate-100 text-slate-600 shrink-0">
            <Send className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Main SMTP Form */}
      <form onSubmit={handleSave} className="card-white overflow-hidden">
        <div className="px-6 py-4 bg-slate-50/70 border-b border-slate-200/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-sky-50 text-sky-700 border border-sky-200">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">SMTP Server & Sender Settings</h3>
              <p className="text-[11px] text-slate-500">
                Configure outgoing mail server for OTPs, invoices, and notifications
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Server Configuration */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              <Server className="w-3.5 h-3.5" /> Mail Server Details
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-1">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  SMTP Host
                </label>
                <input
                  type="text"
                  value={form.smtpHost}
                  onChange={(e) => setForm({ ...form, smtpHost: e.target.value })}
                  placeholder="smtp.gmail.com"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  SMTP Port
                </label>
                <input
                  type="number"
                  value={form.smtpPort}
                  onChange={(e) => setForm({ ...form, smtpPort: Number(e.target.value) || 587 })}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Encryption
                </label>
                <select
                  value={form.encryption}
                  onChange={(e) =>
                    setForm({ ...form, encryption: e.target.value as 'tls' | 'ssl' | 'none' })
                  }
                  className="w-full px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-primary cursor-pointer"
                >
                  <option value="tls">TLS (Recommended)</option>
                  <option value="ssl">SSL</option>
                  <option value="none">None</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  SMTP Username
                </label>
                <input
                  type="text"
                  value={form.smtpUser}
                  onChange={(e) => setForm({ ...form, smtpUser: e.target.value })}
                  placeholder="noreply@yourdomain.com"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  SMTP Password / App Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={form.smtpPassword}
                    onChange={(e) => setForm({ ...form, smtpPassword: e.target.value })}
                    placeholder="••••••••••••••••••••"
                    className="w-full pl-3 pr-9 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Sender Details */}
          <div className="pt-4 border-t border-slate-100 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              <Send className="w-3.5 h-3.5" /> Sender Identity
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  From Name
                </label>
                <input
                  type="text"
                  value={form.fromName}
                  onChange={(e) => setForm({ ...form, fromName: e.target.value })}
                  placeholder="DrivePulse"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  From Email Address
                </label>
                <input
                  type="email"
                  value={form.fromEmail}
                  onChange={(e) => setForm({ ...form, fromEmail: e.target.value })}
                  placeholder="noreply@yourdomain.com"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-primary"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Google Maps API Key
                </label>
                <div className="relative">
                  <input
                    type={showMapKey ? 'text' : 'password'}
                    value={form.googleMapKey}
                    onChange={(e) => setForm({ ...form, googleMapKey: e.target.value })}
                    placeholder="AIzaSyxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                    className="w-full pl-3 pr-9 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowMapKey(!showMapKey)}
                    className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showMapKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-200/80 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>SMTP credentials are stored securely in MongoDB</span>
          </div>
          <button
            type="submit"
            disabled={isSaving}
            className="px-5 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-xs transition-all cursor-pointer disabled:opacity-50"
          >
            {isSaving ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            {isSaving ? 'Saving...' : 'Save Email Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}

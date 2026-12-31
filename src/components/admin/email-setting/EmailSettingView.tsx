'use client';

import React, { useEffect, useState } from 'react';
import {
  Mail,
  Save,
  RefreshCw,
  Eye,
  EyeOff,
  ShieldCheck,
  Send,
  MessageSquare,
  KeyRound,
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
    fromName: 'DRIVONIX',
    fromEmail: '',
    googleMapKey: '',
    isEnabled: true,
    emailOtpEnabled: false,
    smsEnabled: true,
    otpGenerate: true,
    dummyOtp: '1234',
    smsUsername: 'DRIVONIX',
    smsApiKey: 'a367d2ed8da1cd7b054e',
    smsSenderId: 'DRIVNX',
    smsTemplateId: '1777179863227996046',
  });

  useEffect(() => {
    const fetchSettings = async () => {
      setIsLoading(true);
      try {
        const res = await fetch('/api/admin/email-setting');
        const json = await res.json();
        if (json.success && json.data) {
          const d = json.data;
          setForm({
            smtpHost: d.smtpHost || '',
            smtpPort: d.smtpPort || 587,
            encryption: d.encryption || 'tls',
            smtpUser: d.smtpUser || '',
            smtpPassword: d.smtpPassword || '',
            fromName: d.fromName || 'DRIVONIX',
            fromEmail: d.fromEmail || '',
            googleMapKey: d.googleMapKey || '',
            isEnabled: d.isEnabled !== false,
            emailOtpEnabled: Boolean(d.emailOtpEnabled),
            smsEnabled: d.smsEnabled !== false,
            otpGenerate: d.otpGenerate !== false,
            dummyOtp: d.dummyOtp || '1234',
            smsUsername: d.smsUsername || 'DRIVONIX',
            smsApiKey: d.smsApiKey || 'a367d2ed8da1cd7b054e',
            smsSenderId: d.smsSenderId || 'DRIVNX',
            smsTemplateId: d.smsTemplateId || '1777179863227996046',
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
        toast.success('Saved', 'Email & OTP settings updated successfully');
      } else {
        toast.error('Error', json.message || 'Failed to save settings');
      }
    } catch (err: any) {
      toast.error('Error', err?.message || 'Network error while saving');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <RefreshCw className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="w-full pb-32 sm:pb-28">
      <form onSubmit={handleSave} className="grid grid-cols-1 xl:grid-cols-12 gap-5 sm:gap-6 items-start">
        {/* Right Column on xl: OTP & SMS Settings */}
        <div className="xl:col-span-5 xl:order-2 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-5 py-4 bg-slate-50/70 border-b border-slate-200/70 flex items-center gap-3">
            <div className="p-2 bg-primary-light text-primary rounded-xl">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-medium text-slate-800">OTP &amp; SMS Gateway</h2>
              <p className="text-xs text-slate-500">Control OTP generation and delivery channels</p>
            </div>
          </div>

          <div className="p-5 space-y-4">
            {/* OTP Mode */}
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-medium text-slate-800">OTP Mode</div>
                  <p className="text-[11px] text-slate-500">Random 4-digit or fixed test OTP</p>
                </div>
                <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/60 shrink-0">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, otpGenerate: true })}
                    className={`px-3 py-1 text-xs font-medium rounded-lg transition ${
                      form.otpGenerate ? 'bg-white text-primary shadow-sm' : 'text-slate-500'
                    }`}
                  >
                    Dynamic
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, otpGenerate: false })}
                    className={`px-3 py-1 text-xs font-medium rounded-lg transition ${
                      !form.otpGenerate ? 'bg-white text-amber-700 shadow-sm' : 'text-slate-500'
                    }`}
                  >
                    Fixed
                  </button>
                </div>
              </div>

              {!form.otpGenerate && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Fixed Test OTP</label>
                  <input
                    type="text"
                    value={form.dummyOtp}
                    onChange={(e) => setForm({ ...form, dummyOtp: e.target.value })}
                    placeholder="1234"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-primary"
                  />
                </div>
              )}
            </div>

            {/* Email OTP Toggle */}
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Send className="w-4 h-4 text-primary shrink-0" />
                <div>
                  <div className="text-sm font-medium text-slate-800">Email OTP</div>
                  <p className="text-[11px] text-slate-500">Send OTP to registered email</p>
                </div>
              </div>
              <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/60 shrink-0">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, emailOtpEnabled: true })}
                  className={`px-3 py-1 text-xs font-medium rounded-lg transition ${
                    form.emailOtpEnabled ? 'bg-white text-primary shadow-sm' : 'text-slate-500'
                  }`}
                >
                  On
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, emailOtpEnabled: false })}
                  className={`px-3 py-1 text-xs font-medium rounded-lg transition ${
                    !form.emailOtpEnabled ? 'bg-white text-slate-700 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  Off
                </button>
              </div>
            </div>

            {/* SMS OTP Toggle */}
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <MessageSquare className="w-4 h-4 text-primary shrink-0" />
                  <div>
                    <div className="text-sm font-medium text-slate-800">SMS OTP</div>
                    <p className="text-[11px] text-slate-500">Send OTP via smslogin.co</p>
                  </div>
                </div>
                <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/60 shrink-0">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, smsEnabled: true })}
                    className={`px-3 py-1 text-xs font-medium rounded-lg transition ${
                      form.smsEnabled ? 'bg-white text-primary shadow-sm' : 'text-slate-500'
                    }`}
                  >
                    On
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, smsEnabled: false })}
                    className={`px-3 py-1 text-xs font-medium rounded-lg transition ${
                      !form.smsEnabled ? 'bg-white text-slate-700 shadow-sm' : 'text-slate-500'
                    }`}
                  >
                    Off
                  </button>
                </div>
              </div>

              {form.smsEnabled && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200/60">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">SMS Username</label>
                    <input
                      type="text"
                      value={form.smsUsername}
                      onChange={(e) => setForm({ ...form, smsUsername: e.target.value })}
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Sender ID</label>
                    <input
                      type="text"
                      value={form.smsSenderId}
                      onChange={(e) => setForm({ ...form, smsSenderId: e.target.value })}
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">SMS API Key</label>
                    <input
                      type="text"
                      value={form.smsApiKey}
                      onChange={(e) => setForm({ ...form, smsApiKey: e.target.value })}
                      className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Template ID</label>
                    <input
                      type="text"
                      value={form.smsTemplateId}
                      onChange={(e) => setForm({ ...form, smsTemplateId: e.target.value })}
                      className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Left Column on xl: SMTP & Google Maps */}
        <div className="xl:col-span-7 xl:order-1 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-5 py-4 bg-slate-50/70 border-b border-slate-200/70 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary-light text-primary rounded-xl">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-medium text-slate-800">SMTP &amp; Google Maps</h2>
                <p className="text-xs text-slate-500">Outgoing email server and Google Maps API key</p>
              </div>
            </div>

            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/60 shrink-0">
              <button
                type="button"
                onClick={() => setForm({ ...form, isEnabled: true })}
                className={`px-3 py-1 text-xs font-medium rounded-lg transition ${
                  form.isEnabled ? 'bg-white text-primary shadow-sm' : 'text-slate-500'
                }`}
              >
                On
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, isEnabled: false })}
                className={`px-3 py-1 text-xs font-medium rounded-lg transition ${
                  !form.isEnabled ? 'bg-white text-slate-700 shadow-sm' : 'text-slate-500'
                }`}
              >
                Off
              </button>
            </div>
          </div>

          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">SMTP Host</label>
              <input
                type="text"
                value={form.smtpHost}
                onChange={(e) => setForm({ ...form, smtpHost: e.target.value })}
                placeholder="smtp.gmail.com"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">SMTP Port</label>
              <input
                type="number"
                value={form.smtpPort}
                onChange={(e) => setForm({ ...form, smtpPort: Number(e.target.value) || 587 })}
                placeholder="587"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Encryption</label>
              <select
                value={form.encryption}
                onChange={(e) => setForm({ ...form, encryption: e.target.value as any })}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-primary"
              >
                <option value="tls">TLS (Recommended)</option>
                <option value="ssl">SSL</option>
                <option value="none">None</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">SMTP Username</label>
              <input
                type="text"
                value={form.smtpUser}
                onChange={(e) => setForm({ ...form, smtpUser: e.target.value })}
                placeholder="user@yourdomain.com"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">SMTP Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.smtpPassword}
                  onChange={(e) => setForm({ ...form, smtpPassword: e.target.value })}
                  placeholder="App password"
                  className="w-full px-3 py-2 pr-10 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">From Name</label>
              <input
                type="text"
                value={form.fromName}
                onChange={(e) => setForm({ ...form, fromName: e.target.value })}
                placeholder="DRIVONIX"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-primary"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1.5">From Email</label>
              <input
                type="email"
                value={form.fromEmail}
                onChange={(e) => setForm({ ...form, fromEmail: e.target.value })}
                placeholder="noreply@yourdomain.com"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-primary"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Google Maps API Key</label>
              <div className="relative">
                <input
                  type={showMapKey ? 'text' : 'password'}
                  value={form.googleMapKey}
                  onChange={(e) => setForm({ ...form, googleMapKey: e.target.value })}
                  placeholder="AIzaSyxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                  className="w-full px-3 py-2 pr-10 text-sm font-mono bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowMapKey(!showMapKey)}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showMapKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Fixed Bottom Save Bar */}
        <div className="fixed bottom-0 left-0 right-0 lg:left-64 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
          <div className="w-full px-4 sm:px-6 py-3 sm:py-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-4">
            <div className="flex items-center justify-center sm:justify-start gap-1.5 text-xs text-slate-500">
              <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
              <span>Settings are stored securely in MongoDB</span>
            </div>
            <button
              type="submit"
              disabled={isSaving}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-primary hover:bg-primary-hover disabled:opacity-60 text-white text-sm font-medium rounded-xl shadow-sm transition cursor-pointer"
            >
              {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {isSaving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

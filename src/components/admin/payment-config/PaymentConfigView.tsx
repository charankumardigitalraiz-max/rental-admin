'use client';

import React, { useEffect, useState } from 'react';
import {
  CreditCard,
  Save,
  RefreshCw,
  Eye,
  EyeOff,
  ShieldCheck,
  KeyRound,
  Globe,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useToast } from '@/context/ToastContext';

export default function PaymentConfigView() {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showSecret, setShowSecret] = useState(false);
  const [showWebhookSecret, setShowWebhookSecret] = useState(false);
  const [showCashfreeSecret, setShowCashfreeSecret] = useState(false);

  const [form, setForm] = useState({
    provider: 'razorpay',
    mode: 'test' as 'test' | 'live',
    keyId: '',
    keySecret: '',
    webhookSecret: '',
    currency: 'INR',
    isEnabled: true,
    cashfreeEnabled: false,
    cashfreeMode: 'test' as 'test' | 'live',
    cashfreeAppId: '',
    cashfreeSecretKey: '',
  });

  useEffect(() => {
    const fetchConfig = async () => {
      setIsLoading(true);
      try {
        const res = await fetch('/api/admin/payment-config');
        const json = await res.json();
        if (json.success && json.data) {
          setForm({
            provider: json.data.provider || 'razorpay',
            mode: json.data.mode === 'live' ? 'live' : 'test',
            keyId: json.data.keyId || '',
            keySecret: json.data.keySecret || '',
            webhookSecret: json.data.webhookSecret || '',
            currency: json.data.currency || 'INR',
            isEnabled: json.data.isEnabled !== false,
            cashfreeEnabled: Boolean(json.data.cashfreeEnabled),
            cashfreeMode: json.data.cashfreeMode === 'live' ? 'live' : 'test',
            cashfreeAppId: json.data.cashfreeAppId || '',
            cashfreeSecretKey: json.data.cashfreeSecretKey || '',
          });
        }
      } catch (err: any) {
        toast.error('Error', err?.message || 'Failed to load payment config');
      } finally {
        setIsLoading(false);
      }
    };
    fetchConfig();
  }, [toast]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await fetch('/api/admin/payment-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (json.success) {
        toast.success('Saved', json.message || 'Payment configuration updated');
      } else {
        toast.error('Error', json.message || 'Failed to save payment config');
      }
    } catch (err: any) {
      toast.error('Error', err?.message || 'Failed to save payment config');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-xs text-slate-500 gap-2.5">
        <RefreshCw className="w-5 h-5 animate-spin text-primary" />
        <span>Loading payment configuration...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Top Status Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card-white p-4 sm:p-5 flex items-center justify-between">
          <div>
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-600 block">
              Gateway Status
            </span>
            <p className="text-base font-bold text-slate-900 mt-1 flex items-center gap-1.5">
              {form.isEnabled ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="text-emerald-700">Active &amp; Enabled</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span className="text-amber-700">Disabled</span>
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setForm((p) => ({ ...p, isEnabled: !p.isEnabled }))}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer shrink-0 ${
              form.isEnabled ? 'bg-emerald-600' : 'bg-slate-300'
            }`}
            aria-label="Toggle Payment Gateway"
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-xs ${
                form.isEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="card-white p-4 sm:p-5 flex items-center justify-between">
          <div>
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-600 block">
              Environment Mode
            </span>
            <p className="text-base font-bold text-slate-900 mt-1 capitalize">
              {form.mode === 'live' ? 'Live Production' : 'Test Sandbox'}
            </p>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold uppercase border ${
              form.mode === 'live'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
          >
            {form.mode}
          </span>
        </div>

        <div className="card-white p-4 sm:p-5 flex items-center justify-between">
          <div>
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-600 block">
              Default Currency
            </span>
            <p className="text-base font-bold text-slate-900 mt-1">{form.currency || 'INR'}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-100 text-slate-700 border border-slate-200">
            <Globe className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Main Configuration Form */}
      <form onSubmit={handleSave} className="card-white overflow-hidden">
        <div className="px-6 py-4 bg-slate-50/80 border-b border-slate-200/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">Razorpay Gateway Credentials</h3>
              <p className="text-xs text-slate-600 font-medium mt-0.5">
                Configure API keys and webhook secrets for customer &amp; driver payments
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* General Settings */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Payment Provider
              </label>
              <input
                type="text"
                value={form.provider}
                onChange={(e) => setForm({ ...form, provider: e.target.value })}
                className="w-full px-3 py-2 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-400 transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Environment Mode
              </label>
              <select
                value={form.mode}
                onChange={(e) => setForm({ ...form, mode: e.target.value as 'test' | 'live' })}
                className="w-full px-3 py-2 text-xs font-bold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-400 cursor-pointer"
              >
                <option value="test">Test / Sandbox Mode</option>
                <option value="live">Live / Production Mode</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Currency Code
              </label>
              <input
                type="text"
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() })}
                placeholder="INR"
                className="w-full px-3 py-2 text-xs font-bold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-400 uppercase"
              />
            </div>
          </div>

          {/* API Credentials */}
          <div className="pt-4 border-t border-slate-100 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-700">
                <KeyRound className="w-3.5 h-3.5 text-slate-600" /> Razorpay API Keys &amp; Secrets
              </div>
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, isEnabled: !p.isEnabled }))}
                className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                  form.isEnabled
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-slate-100 text-slate-500 border-slate-200'
                }`}
              >
                {form.isEnabled ? 'Razorpay Enabled' : 'Razorpay Disabled'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Razorpay Key ID
                </label>
                <input
                  type="text"
                  value={form.keyId}
                  onChange={(e) => setForm({ ...form, keyId: e.target.value })}
                  placeholder="rzp_test_xxxxxxxxxxxx"
                  className="w-full px-3 py-2 text-xs font-mono font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Razorpay Key Secret
                </label>
                <div className="relative">
                  <input
                    type={showSecret ? 'text' : 'password'}
                    value={form.keySecret}
                    onChange={(e) => setForm({ ...form, keySecret: e.target.value })}
                    placeholder="••••••••••••••••••••"
                    className="w-full pl-3 pr-9 py-2 text-xs font-mono font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSecret(!showSecret)}
                    className="absolute right-2.5 top-2 text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Webhook Secret <span className="text-slate-500 font-medium">(Optional)</span>
                </label>
                <div className="relative">
                  <input
                    type={showWebhookSecret ? 'text' : 'password'}
                    value={form.webhookSecret}
                    onChange={(e) => setForm({ ...form, webhookSecret: e.target.value })}
                    placeholder="whsec_xxxxxxxxxxxxxxxx"
                    className="w-full pl-3 pr-9 py-2 text-xs font-mono font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowWebhookSecret(!showWebhookSecret)}
                    className="absolute right-2.5 top-2 text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    {showWebhookSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Cashfree Gateway Credentials */}
          <div className="pt-4 border-t border-slate-100 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                <CreditCard className="w-3.5 h-3.5" /> Cashfree Gateway Credentials
              </div>
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, cashfreeEnabled: !p.cashfreeEnabled }))}
                className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                  form.cashfreeEnabled
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-slate-100 text-slate-500 border-slate-200'
                }`}
              >
                {form.cashfreeEnabled ? 'Cashfree Enabled' : 'Cashfree Disabled'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Cashfree Mode
                </label>
                <select
                  value={form.cashfreeMode}
                  onChange={(e) =>
                    setForm({ ...form, cashfreeMode: e.target.value as 'test' | 'live' })
                  }
                  className="w-full px-3 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-400 cursor-pointer"
                >
                  <option value="test">Test / Sandbox Mode</option>
                  <option value="live">Live / Production Mode</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Cashfree App ID
                </label>
                <input
                  type="text"
                  value={form.cashfreeAppId}
                  onChange={(e) => setForm({ ...form, cashfreeAppId: e.target.value })}
                  placeholder="TEST1234567890"
                  className="w-full px-3 py-2 text-xs font-mono font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Cashfree Secret Key
                </label>
                <div className="relative">
                  <input
                    type={showCashfreeSecret ? 'text' : 'password'}
                    value={form.cashfreeSecretKey}
                    onChange={(e) => setForm({ ...form, cashfreeSecretKey: e.target.value })}
                    placeholder="••••••••••••••••••••"
                    className="w-full pl-3 pr-9 py-2 text-xs font-mono font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCashfreeSecret(!showCashfreeSecret)}
                    className="absolute right-2.5 top-2 text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    {showCashfreeSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50/80 border-t border-slate-200/80 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Credentials are stored securely in MongoDB</span>
          </div>
          <button
            type="submit"
            disabled={isSaving}
            className="px-5 py-2 bg-[#023526] hover:bg-[#034834] text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer disabled:opacity-50 active:scale-95"
          >
            {isSaving ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            {isSaving ? 'Saving...' : 'Save Payment Config'}
          </button>
        </div>
      </form>
    </div>
  );
}

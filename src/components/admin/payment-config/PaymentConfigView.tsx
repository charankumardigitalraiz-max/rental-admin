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
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useToast } from '@/context/ToastContext';

export default function PaymentConfigView() {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [showTestSecret, setShowTestSecret] = useState(false);
  const [showTestWebhook, setShowTestWebhook] = useState(false);
  const [showLiveSecret, setShowLiveSecret] = useState(false);
  const [showLiveWebhook, setShowLiveWebhook] = useState(false);
  const [showCashfreeTestSecret, setShowCashfreeTestSecret] = useState(false);
  const [showCashfreeLiveSecret, setShowCashfreeLiveSecret] = useState(false);

  const [form, setForm] = useState({
    provider: 'razorpay',
    mode: 'test' as 'test' | 'live',
    testKeyId: '',
    testKeySecret: '',
    testWebhookSecret: '',
    liveKeyId: '',
    liveKeySecret: '',
    liveWebhookSecret: '',
    currency: 'INR',
    isEnabled: true,
    cashfreeEnabled: false,
    cashfreeMode: 'test' as 'test' | 'live',
    cashfreeTestAppId: '',
    cashfreeTestSecretKey: '',
    cashfreeLiveAppId: '',
    cashfreeLiveSecretKey: '',
  });

  useEffect(() => {
    const fetchConfig = async () => {
      setIsLoading(true);
      try {
        const res = await fetch('/api/admin/payment-config');
        const json = await res.json();
        if (json.success && json.data) {
          const d = json.data;
          const rzpMode = d.mode === 'live' ? 'live' : 'test';
          const cfMode = d.cashfreeMode === 'live' ? 'live' : 'test';
          setForm({
            provider: d.provider || 'razorpay',
            mode: rzpMode,
            testKeyId: d.testKeyId || (rzpMode === 'test' ? d.keyId || '' : ''),
            testKeySecret: d.testKeySecret || (rzpMode === 'test' ? d.keySecret || '' : ''),
            testWebhookSecret: d.testWebhookSecret || (rzpMode === 'test' ? d.webhookSecret || '' : ''),
            liveKeyId: d.liveKeyId || (rzpMode === 'live' ? d.keyId || '' : ''),
            liveKeySecret: d.liveKeySecret || (rzpMode === 'live' ? d.keySecret || '' : ''),
            liveWebhookSecret: d.liveWebhookSecret || (rzpMode === 'live' ? d.webhookSecret || '' : ''),
            currency: d.currency || 'INR',
            isEnabled: d.isEnabled !== false,
            cashfreeEnabled: Boolean(d.cashfreeEnabled),
            cashfreeMode: cfMode,
            cashfreeTestAppId: d.cashfreeTestAppId || (cfMode === 'test' ? d.cashfreeAppId || '' : ''),
            cashfreeTestSecretKey: d.cashfreeTestSecretKey || (cfMode === 'test' ? d.cashfreeSecretKey || '' : ''),
            cashfreeLiveAppId: d.cashfreeLiveAppId || (cfMode === 'live' ? d.cashfreeAppId || '' : ''),
            cashfreeLiveSecretKey: d.cashfreeLiveSecretKey || (cfMode === 'live' ? d.cashfreeSecretKey || '' : ''),
          });
        }
      } catch {
        toast.error('Error', 'Failed to load payment configuration');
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
        toast.success('Saved', 'Payment configuration updated successfully');
      } else {
        toast.error('Error', json.message || 'Failed to save configuration');
      }
    } catch {
      toast.error('Error', 'Network error while saving');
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
    <div className="w-full pb-32 sm:pb-28 space-y-5 sm:space-y-6">
      <form onSubmit={handleSave} className="space-y-6">
        {/* Razorpay Card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-6 py-4 bg-slate-50/70 border-b border-slate-200/70 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary-light text-primary rounded-xl">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-medium text-slate-800">Razorpay</h2>
                <p className="text-xs text-slate-500">Primary UPI, Card &amp; QR Payment Gateway</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 sm:gap-4 w-full sm:w-auto justify-between sm:justify-end">
              <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/60">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, mode: 'test' })}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition ${form.mode === 'test'
                      ? 'bg-white text-amber-700 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                    }`}
                >
                  Test Mode
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, mode: 'live' })}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition ${form.mode === 'live'
                      ? 'bg-white text-primary shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                    }`}
                >
                  Production (Live)
                </button>
              </div>

              <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/60 shrink-0">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, isEnabled: true })}
                  className={`px-3 py-1 text-xs font-medium rounded-lg transition ${form.isEnabled ? 'bg-white text-primary shadow-sm' : 'text-slate-500'
                    }`}
                >
                  On
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, isEnabled: false })}
                  className={`px-3 py-1 text-xs font-medium rounded-lg transition ${!form.isEnabled ? 'bg-white text-slate-700 shadow-sm' : 'text-slate-500'
                    }`}
                >
                  Off
                </button>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            {/* Test Credentials */}
            <div
              className={`rounded-xl border p-4 space-y-4 ${form.mode === 'test' ? 'border-amber-300 bg-amber-50/30' : 'border-gray-200 bg-gray-50/40'
                }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-gray-800 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  Test Credentials
                </span>
                {form.mode === 'test' && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                    Active
                  </span>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Test Key ID</label>
                <input
                  type="text"
                  value={form.testKeyId}
                  onChange={(e) => setForm({ ...form, testKeyId: e.target.value })}
                  placeholder="rzp_test_xxxxxxxxxxxx"
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Test Key Secret</label>
                <div className="relative">
                  <input
                    type={showTestSecret ? 'text' : 'password'}
                    value={form.testKeySecret}
                    onChange={(e) => setForm({ ...form, testKeySecret: e.target.value })}
                    placeholder="Enter test key secret"
                    className="w-full px-3 py-2 pr-10 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowTestSecret(!showTestSecret)}
                    className="absolute right-2.5 top-2.5 text-gray-400 hover:text-gray-600"
                  >
                    {showTestSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Test Webhook Secret</label>
                <div className="relative">
                  <input
                    type={showTestWebhook ? 'text' : 'password'}
                    value={form.testWebhookSecret}
                    onChange={(e) => setForm({ ...form, testWebhookSecret: e.target.value })}
                    placeholder="Optional test webhook secret"
                    className="w-full px-3 py-2 pr-10 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowTestWebhook(!showTestWebhook)}
                    className="absolute right-2.5 top-2.5 text-gray-400 hover:text-gray-600"
                  >
                    {showTestWebhook ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Production (Live) Credentials */}
            <div
              className={`rounded-xl border p-4 space-y-4 ${form.mode === 'live' ? 'border-emerald-300 bg-emerald-50/30' : 'border-gray-200 bg-gray-50/40'
                }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-gray-800 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Production (Live) Credentials
                </span>
                {form.mode === 'live' && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                    Active
                  </span>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Live Key ID</label>
                <input
                  type="text"
                  value={form.liveKeyId}
                  onChange={(e) => setForm({ ...form, liveKeyId: e.target.value })}
                  placeholder="rzp_live_xxxxxxxxxxxx"
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Live Key Secret</label>
                <div className="relative">
                  <input
                    type={showLiveSecret ? 'text' : 'password'}
                    value={form.liveKeySecret}
                    onChange={(e) => setForm({ ...form, liveKeySecret: e.target.value })}
                    placeholder="Enter live key secret"
                    className="w-full px-3 py-2 pr-10 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLiveSecret(!showLiveSecret)}
                    className="absolute right-2.5 top-2.5 text-gray-400 hover:text-gray-600"
                  >
                    {showLiveSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Live Webhook Secret</label>
                <div className="relative">
                  <input
                    type={showLiveWebhook ? 'text' : 'password'}
                    value={form.liveWebhookSecret}
                    onChange={(e) => setForm({ ...form, liveWebhookSecret: e.target.value })}
                    placeholder="Optional live webhook secret"
                    className="w-full px-3 py-2 pr-10 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLiveWebhook(!showLiveWebhook)}
                    className="absolute right-2.5 top-2.5 text-gray-400 hover:text-gray-600"
                  >
                    {showLiveWebhook ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Cashfree Card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-6 py-4 bg-slate-50/70 border-b border-slate-200/70 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary-light text-primary rounded-xl">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-medium text-slate-800">Cashfree</h2>
                <p className="text-xs text-slate-500">Secondary Payment Gateway</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 sm:gap-4 w-full sm:w-auto justify-between sm:justify-end">
              <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/60">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, cashfreeMode: 'test' })}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition ${form.cashfreeMode === 'test'
                      ? 'bg-white text-amber-700 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                    }`}
                >
                  Test Mode
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, cashfreeMode: 'live' })}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition ${form.cashfreeMode === 'live'
                      ? 'bg-white text-primary shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                    }`}
                >
                  Production (Live)
                </button>
              </div>

              <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/60 shrink-0">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, cashfreeEnabled: true })}
                  className={`px-3 py-1 text-xs font-medium rounded-lg transition ${form.cashfreeEnabled ? 'bg-white text-primary shadow-sm' : 'text-slate-500'
                    }`}
                >
                  On
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, cashfreeEnabled: false })}
                  className={`px-3 py-1 text-xs font-medium rounded-lg transition ${!form.cashfreeEnabled ? 'bg-white text-slate-700 shadow-sm' : 'text-slate-500'
                    }`}
                >
                  Off
                </button>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            <div
              className={`rounded-xl border p-4 space-y-4 ${form.cashfreeMode === 'test' ? 'border-amber-300 bg-amber-50/30' : 'border-gray-200 bg-gray-50/40'
                }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-gray-800">Test Credentials</span>
                {form.cashfreeMode === 'test' && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                    Active
                  </span>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Test App ID</label>
                <input
                  type="text"
                  value={form.cashfreeTestAppId}
                  onChange={(e) => setForm({ ...form, cashfreeTestAppId: e.target.value })}
                  placeholder="Enter Cashfree test App ID"
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Test Secret Key</label>
                <div className="relative">
                  <input
                    type={showCashfreeTestSecret ? 'text' : 'password'}
                    value={form.cashfreeTestSecretKey}
                    onChange={(e) => setForm({ ...form, cashfreeTestSecretKey: e.target.value })}
                    placeholder="Enter Cashfree test secret key"
                    className="w-full px-3 py-2 pr-10 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCashfreeTestSecret(!showCashfreeTestSecret)}
                    className="absolute right-2.5 top-2.5 text-gray-400 hover:text-gray-600"
                  >
                    {showCashfreeTestSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            <div
              className={`rounded-xl border p-4 space-y-4 ${form.cashfreeMode === 'live' ? 'border-emerald-300 bg-emerald-50/30' : 'border-gray-200 bg-gray-50/40'
                }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-gray-800">Production (Live) Credentials</span>
                {form.cashfreeMode === 'live' && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                    Active
                  </span>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Live App ID</label>
                <input
                  type="text"
                  value={form.cashfreeLiveAppId}
                  onChange={(e) => setForm({ ...form, cashfreeLiveAppId: e.target.value })}
                  placeholder="Enter Cashfree live App ID"
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Live Secret Key</label>
                <div className="relative">
                  <input
                    type={showCashfreeLiveSecret ? 'text' : 'password'}
                    value={form.cashfreeLiveSecretKey}
                    onChange={(e) => setForm({ ...form, cashfreeLiveSecretKey: e.target.value })}
                    placeholder="Enter Cashfree live secret key"
                    className="w-full px-3 py-2 pr-10 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCashfreeLiveSecret(!showCashfreeLiveSecret)}
                    className="absolute right-2.5 top-2.5 text-gray-400 hover:text-gray-600"
                  >
                    {showCashfreeLiveSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="fixed bottom-0 left-0 right-0 lg:left-64 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
          <div className="w-full px-4 sm:px-6 py-3 sm:py-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-4">
            <div className="flex items-center justify-center sm:justify-start gap-2 text-xs text-slate-500">
              <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
              <span>Active Razorpay mode:</span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${form.mode === 'live'
                    ? 'bg-primary-light text-primary'
                    : 'bg-amber-50 text-amber-700 border border-amber-200/70'
                  }`}
              >
                {form.mode === 'live' ? 'Production (Live)' : 'Test (Sandbox)'}
              </span>
            </div>
            <button
              type="submit"
              disabled={isSaving}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-primary hover:bg-brand-primary-hover disabled:opacity-60 text-white font-medium rounded-xl shadow-sm transition cursor-pointer"
            >
              {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {isSaving ? 'Saving...' : 'Save Configuration'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

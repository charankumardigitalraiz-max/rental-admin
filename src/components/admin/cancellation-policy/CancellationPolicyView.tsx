'use client';

import React, { useState, useEffect } from 'react';
import { useToast } from '@/context/ToastContext';
import {
  Save,
  RefreshCw,
  Ban,
  AlertTriangle,
  Clock,
  Percent,
} from 'lucide-react';

export interface CustomerCancellationConfig {
  freeCancelWindowMinutes: number; // e.g. 5 mins
  feeAfterAssigned: number; // e.g. ₹50
  feeAfterArrived: number; // e.g. ₹100
  outstationCancelFee: number; // e.g. ₹250
  driverSharePercent: number; // e.g. 75%
  maxCancelFeeCap: number; // e.g. ₹500
}

export interface DriverCancellationConfig {
  gracePeriodMinutes: number; // e.g. 2 mins
  penaltyAfterAccept: number; // e.g. ₹75
  penaltyAfterArrive: number; // e.g. ₹150
  weeklyFreeCancels: number; // e.g. 2
  customerCreditAmount: number; // e.g. ₹50
}

export interface WaitingTimeConfig {
  freeWaitTimeMinutes: number; // e.g. 10 mins
  chargePerMinute: number; // e.g. ₹3/min
  autoCancelTimeoutMinutes: number; // e.g. 20 mins
}

const DEFAULT_CUSTOMER_CONFIG: CustomerCancellationConfig = {
  freeCancelWindowMinutes: 5,
  feeAfterAssigned: 50,
  feeAfterArrived: 100,
  outstationCancelFee: 250,
  driverSharePercent: 75,
  maxCancelFeeCap: 500,
};

const DEFAULT_DRIVER_CONFIG: DriverCancellationConfig = {
  gracePeriodMinutes: 2,
  penaltyAfterAccept: 75,
  penaltyAfterArrive: 150,
  weeklyFreeCancels: 2,
  customerCreditAmount: 50,
};

const DEFAULT_WAITING_CONFIG: WaitingTimeConfig = {
  freeWaitTimeMinutes: 10,
  chargePerMinute: 3,
  autoCancelTimeoutMinutes: 20,
};

export default function CancellationPolicyView() {
  const { toast } = useToast();
  const [customerConfig, setCustomerConfig] =
    useState<CustomerCancellationConfig>(DEFAULT_CUSTOMER_CONFIG);
  const [driverConfig, setDriverConfig] =
    useState<DriverCancellationConfig>(DEFAULT_DRIVER_CONFIG);
  const [waitingConfig, setWaitingConfig] =
    useState<WaitingTimeConfig>(DEFAULT_WAITING_CONFIG);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const fetchPolicy = async () => {
      setIsLoading(true);
      try {
        const res = await fetch('/api/admin/cancellation-policy');
        const json = await res.json();
        if (json.success && json.data) {
          if (json.data.customerConfig) setCustomerConfig(json.data.customerConfig);
          if (json.data.driverConfig) setDriverConfig(json.data.driverConfig);
          if (json.data.waitingConfig) setWaitingConfig(json.data.waitingConfig);
        }
      } catch (err: any) {
        toast.error('Error', err?.message || 'Failed to load cancellation policy');
      } finally {
        setIsLoading(false);
      }
    };
    fetchPolicy();
  }, [toast]);

  const handleReset = () => {
    setCustomerConfig(DEFAULT_CUSTOMER_CONFIG);
    setDriverConfig(DEFAULT_DRIVER_CONFIG);
    setWaitingConfig(DEFAULT_WAITING_CONFIG);
    toast.info('Settings Reset', 'All cancellation policy rules have been restored to defaults.');
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await fetch('/api/admin/cancellation-policy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerConfig,
          driverConfig,
          waitingConfig,
        }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success(
          'Policy Saved',
          json.message || 'Cancellation charges, driver penalties, and waiting time rules have been updated.'
        );
      } else {
        toast.error('Error', json.message || 'Failed to save cancellation policy');
      }
    } catch (err: any) {
      toast.error('Error', err?.message || 'Failed to save cancellation policy');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-xs text-slate-500 gap-2.5">
        <RefreshCw className="w-5 h-5 animate-spin text-primary" />
        <span>Loading cancellation policy...</span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between gap-3 bg-white p-3 sm:p-4 rounded-xl border border-slate-200/80 shadow-2xs">
        <div>
          <h2 className="text-xs font-semibold text-slate-800 uppercase tracking-wider">
            Cancellation & Waiting Policy Configuration
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleReset}
            disabled={isSaving}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-[#023526] rounded-lg hover:bg-[#034834] transition-all shadow-2xs cursor-pointer disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5 text-[#c5a880]" />
            <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </div>

      {/* Row 1: Customer Cancellation & Driver Cancellation (2-Column Grid) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Card 1: Customer Cancellation Policy */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-2xs space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center shrink-0 border border-rose-100">
              <Ban className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 tracking-tight">
                Customer Cancellation Charges
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
            {/* Free Cancel Window */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Free Cancellation Window (After Order Accepted) (Mins)
              </label>
              <input
                type="number"
                min={0}
                value={customerConfig.freeCancelWindowMinutes}
                onChange={(e) =>
                  setCustomerConfig({
                    ...customerConfig,
                    freeCancelWindowMinutes: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-600 shadow-2xs"
              />
            </div>

            {/* Fee After Driver Assigned */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Fee After Driver Assigned (₹)
              </label>
              <input
                type="number"
                min={0}
                value={customerConfig.feeAfterAssigned}
                onChange={(e) =>
                  setCustomerConfig({
                    ...customerConfig,
                    feeAfterAssigned: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-600 shadow-2xs"
              />
            </div>

            {/* Fee After Driver Arrived */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Fee After Driver Arrived (₹)
              </label>
              <input
                type="number"
                min={0}
                value={customerConfig.feeAfterArrived}
                onChange={(e) =>
                  setCustomerConfig({
                    ...customerConfig,
                    feeAfterArrived: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-600 shadow-2xs"
              />
            </div>

            {/* Outstation Booking Cancel Fee */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Outstation Booking Cancel Fee (₹)
              </label>
              <input
                type="number"
                min={0}
                value={customerConfig.outstationCancelFee}
                onChange={(e) =>
                  setCustomerConfig({
                    ...customerConfig,
                    outstationCancelFee: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-600 shadow-2xs"
              />
            </div>

            {/* Driver Compensation Share */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Driver Share (%)
              </label>
              <div className="relative">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={customerConfig.driverSharePercent}
                  onChange={(e) =>
                    setCustomerConfig({
                      ...customerConfig,
                      driverSharePercent: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-600 shadow-2xs pr-8"
                />
                <Percent className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5" />
              </div>
            </div>

            {/* Max Cancellation Cap */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Max Cancel Fee Cap (₹)
              </label>
              <input
                type="number"
                min={0}
                value={customerConfig.maxCancelFeeCap}
                onChange={(e) =>
                  setCustomerConfig({
                    ...customerConfig,
                    maxCancelFeeCap: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-600 shadow-2xs"
              />
            </div>
          </div>
        </div>

        {/* Card 2: Driver Cancellation Penalties */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-2xs space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0 border border-amber-100">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 tracking-tight">
                Driver Cancellation Penalties
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
            {/* Grace Period */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Free Grace Period (After Accept) (Mins)
              </label>
              <input
                type="number"
                min={0}
                value={driverConfig.gracePeriodMinutes}
                onChange={(e) =>
                  setDriverConfig({
                    ...driverConfig,
                    gracePeriodMinutes: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-600 shadow-2xs"
              />
            </div>

            {/* Penalty After Accept */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Penalty After Accept (₹)
              </label>
              <input
                type="number"
                min={0}
                value={driverConfig.penaltyAfterAccept}
                onChange={(e) =>
                  setDriverConfig({
                    ...driverConfig,
                    penaltyAfterAccept: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-600 shadow-2xs"
              />
            </div>

            {/* Penalty After Arrive */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Penalty After Arriving (₹)
              </label>
              <input
                type="number"
                min={0}
                value={driverConfig.penaltyAfterArrive}
                onChange={(e) =>
                  setDriverConfig({
                    ...driverConfig,
                    penaltyAfterArrive: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-600 shadow-2xs"
              />
            </div>

            {/* Free Weekly Cancels */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Free Weekly Cancels Quota
              </label>
              <input
                type="number"
                min={0}
                value={driverConfig.weeklyFreeCancels}
                onChange={(e) =>
                  setDriverConfig({
                    ...driverConfig,
                    weeklyFreeCancels: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-600 shadow-2xs"
              />
            </div>

            {/* Customer Inconvenience Credit */}
            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Customer Inconvenience Credit (₹)
              </label>
              <input
                type="number"
                min={0}
                value={driverConfig.customerCreditAmount}
                onChange={(e) =>
                  setDriverConfig({
                    ...driverConfig,
                    customerCreditAmount: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-600 shadow-2xs"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Pickup Waiting Time Charges (Compact Normal Card) */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-2xs space-y-4 max-w-xl">
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
          <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0 border border-blue-100">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 tracking-tight">
              Pickup Waiting Time Charges
            </h3>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
          {/* Free Wait Time */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 block">
              Free Wait Time (Mins)
            </label>
            <input
              type="number"
              min={0}
              value={waitingConfig.freeWaitTimeMinutes}
              onChange={(e) =>
                setWaitingConfig({
                  ...waitingConfig,
                  freeWaitTimeMinutes: Number(e.target.value),
                })
              }
              className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-600 shadow-2xs"
            />
          </div>

          {/* Charge Per Minute */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 block">
              Charge (₹ / Min)
            </label>
            <input
              type="number"
              min={0}
              step={0.5}
              value={waitingConfig.chargePerMinute}
              onChange={(e) =>
                setWaitingConfig({
                  ...waitingConfig,
                  chargePerMinute: Number(e.target.value),
                })
              }
              className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-600 shadow-2xs"
            />
          </div>

          {/* Auto Cancel Timeout */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 block">
              Auto-Cancel Timeout (Mins)
            </label>
            <input
              type="number"
              min={0}
              value={waitingConfig.autoCancelTimeoutMinutes}
              onChange={(e) =>
                setWaitingConfig({
                  ...waitingConfig,
                  autoCancelTimeoutMinutes: Number(e.target.value),
                })
              }
              className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-600 shadow-2xs"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

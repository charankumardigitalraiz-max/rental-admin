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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#111827]">
            Cancellation & Waiting Policy
          </h1>
          <p className="mt-0.5 text-sm text-[#6b7280]">
            Configure customer cancellation fees, driver penalties, and pickup waiting charges.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleReset}
            disabled={isSaving}
            className="flex h-9 items-center gap-1.5 px-3.5 text-sm font-medium text-[#374151] bg-white border border-[#e5e7eb] rounded-lg hover:bg-[#f3f4f6] hover:text-[#111827] transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#6b7280]" />
            <span>Reset Defaults</span>
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex h-9 items-center gap-1.5 px-4 text-sm font-medium text-white bg-[#023526] rounded-lg hover:bg-[#034834] transition-colors cursor-pointer disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5 text-[#c5a880]" />
            <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </div>

      {/* Row 1: Customer Cancellation & Driver Cancellation (2-Column Grid) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 1: Customer Cancellation Policy */}
        <div className="card-white p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[#e5e7eb]">
            <div className="w-8 h-8 rounded-lg bg-[#ef4444]/10 text-[#ef4444] flex items-center justify-center shrink-0">
              <Ban className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#111827] leading-none">
                Customer Cancellation Charges
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            {/* Free Cancel Window */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#374151] block">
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
                className="w-full h-9 px-3 text-sm font-medium text-[#111827] bg-white border border-[#e5e7eb] rounded-lg focus:outline-none focus:border-[#023526]"
              />
            </div>

            {/* Fee After Driver Assigned */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#374151] block">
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
                className="w-full h-9 px-3 text-sm font-medium text-[#111827] bg-white border border-[#e5e7eb] rounded-lg focus:outline-none focus:border-[#023526]"
              />
            </div>

            {/* Fee After Driver Arrived */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#374151] block">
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
                className="w-full h-9 px-3 text-sm font-medium text-[#111827] bg-white border border-[#e5e7eb] rounded-lg focus:outline-none focus:border-[#023526]"
              />
            </div>

            {/* Outstation Booking Cancel Fee */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#374151] block">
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
                className="w-full h-9 px-3 text-sm font-medium text-[#111827] bg-white border border-[#e5e7eb] rounded-lg focus:outline-none focus:border-[#023526]"
              />
            </div>

            {/* Driver Compensation Share */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#374151] block">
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
                  className="w-full h-9 px-3 text-sm font-medium text-[#111827] bg-white border border-[#e5e7eb] rounded-lg focus:outline-none focus:border-[#023526] pr-8"
                />
                <Percent className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5" />
              </div>
            </div>

            {/* Max Cancellation Cap */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#374151] block">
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
                className="w-full h-9 px-3 text-sm font-medium text-[#111827] bg-white border border-[#e5e7eb] rounded-lg focus:outline-none focus:border-[#023526]"
              />
            </div>
          </div>
        </div>

        {/* Card 2: Driver Cancellation Penalties */}
        <div className="card-white p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[#e5e7eb]">
            <div className="w-8 h-8 rounded-lg bg-[#f59e0b]/10 text-[#f59e0b] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#111827] leading-none">
                Driver Cancellation Penalties
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            {/* Grace Period */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#374151] block">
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
                className="w-full h-9 px-3 text-sm font-medium text-[#111827] bg-white border border-[#e5e7eb] rounded-lg focus:outline-none focus:border-[#023526]"
              />
            </div>

            {/* Penalty After Accept */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#374151] block">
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
                className="w-full h-9 px-3 text-sm font-medium text-[#111827] bg-white border border-[#e5e7eb] rounded-lg focus:outline-none focus:border-[#023526]"
              />
            </div>

            {/* Penalty After Arrive */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#374151] block">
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
                className="w-full h-9 px-3 text-sm font-medium text-[#111827] bg-white border border-[#e5e7eb] rounded-lg focus:outline-none focus:border-[#023526]"
              />
            </div>

            {/* Free Weekly Cancels */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#374151] block">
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
                className="w-full h-9 px-3 text-sm font-medium text-[#111827] bg-white border border-[#e5e7eb] rounded-lg focus:outline-none focus:border-[#023526]"
              />
            </div>

            {/* Customer Inconvenience Credit */}
            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-medium text-[#374151] block">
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
                className="w-full h-9 px-3 text-sm font-medium text-[#111827] bg-white border border-[#e5e7eb] rounded-lg focus:outline-none focus:border-[#023526]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Pickup Waiting Time Charges */}
      <div className="card-white p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-[#e5e7eb]">
          <div className="w-8 h-8 rounded-lg bg-[#3b82f6]/10 text-[#3b82f6] flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#111827] leading-none">
              Pickup Waiting Time Charges
            </h3>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
          {/* Free Wait Time */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#374151] block">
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
              className="w-full h-9 px-3 text-sm font-medium text-[#111827] bg-white border border-[#e5e7eb] rounded-lg focus:outline-none focus:border-[#023526]"
            />
          </div>

          {/* Charge Per Minute */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#374151] block">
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
              className="w-full h-9 px-3 text-sm font-medium text-[#111827] bg-white border border-[#e5e7eb] rounded-lg focus:outline-none focus:border-[#023526]"
            />
          </div>

          {/* Auto Cancel Timeout */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#374151] block">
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
              className="w-full h-9 px-3 text-sm font-medium text-[#111827] bg-white border border-[#e5e7eb] rounded-lg focus:outline-none focus:border-[#023526]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

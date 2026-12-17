'use client';

import React, { useState, useEffect } from 'react';
import { useToast } from '@/context/ToastContext';
import {
  Save,
  RefreshCw,
  Gift,
  Users,
  Car,
  AlertTriangle,
  Percent,
  Receipt,
  Briefcase,
} from 'lucide-react';

export interface UserReferConfig {
  referrerReward: number; // How much is payable to referring user
  refereeReward: number;  // How much is given to the friend
  requiredBookings: number; // Completed bookings required before referral reward is credited
}

export interface DriverReferConfig {
  referrerReward: number; // How much is payable to referring driver
  refereeReward: number;  // Joining bonus given to referred driver
  requiredTrips: number;  // Trips completed before referral payout unlocks
}

export interface DriverRejectionConfig {
  rejectionLimit: number; // Driver daily rejection limit
  deductionAmount: number; // Final rejection deduction price (₹)
}

export interface TaxConfig {
  driverBookingGstEnabled: boolean;
  driverBookingGstPercentage: number;
  valetParkingGstEnabled: boolean;
  valetParkingGstPercentage: number;
}

export interface JobPostingConfig {
  postingFee: number;
}

const DEFAULT_USER_REFER_CONFIG: UserReferConfig = {
  referrerReward: 100,
  refereeReward: 50,
  requiredBookings: 1,
};

const DEFAULT_DRIVER_REFER_CONFIG: DriverReferConfig = {
  referrerReward: 500,
  refereeReward: 250,
  requiredTrips: 10,
};

const DEFAULT_REJECTION_CONFIG: DriverRejectionConfig = {
  rejectionLimit: 3,
  deductionAmount: 50,
};

const DEFAULT_TAX_CONFIG: TaxConfig = {
  driverBookingGstEnabled: true,
  driverBookingGstPercentage: 5,
  valetParkingGstEnabled: true,
  valetParkingGstPercentage: 18,
};

const DEFAULT_JOB_POSTING_CONFIG: JobPostingConfig = {
  postingFee: 499,
};

export default function ChargesLimitsView() {
  const { toast } = useToast();
  const [userReferConfig, setUserReferConfig] = useState<UserReferConfig>(DEFAULT_USER_REFER_CONFIG);
  const [driverReferConfig, setDriverReferConfig] = useState<DriverReferConfig>(DEFAULT_DRIVER_REFER_CONFIG);
  const [rejectionConfig, setRejectionConfig] = useState<DriverRejectionConfig>(DEFAULT_REJECTION_CONFIG);
  const [taxConfig, setTaxConfig] = useState<TaxConfig>(DEFAULT_TAX_CONFIG);
  const [jobPostingConfig, setJobPostingConfig] = useState<JobPostingConfig>(DEFAULT_JOB_POSTING_CONFIG);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const fetchConfig = async () => {
      setIsLoading(true);
      try {
        const res = await fetch('/api/admin/charges-limits');
        const json = await res.json();
        if (json.success && json.data) {
          if (json.data.userReferConfig) setUserReferConfig(json.data.userReferConfig);
          if (json.data.driverReferConfig) setDriverReferConfig(json.data.driverReferConfig);
          if (json.data.rejectionConfig) {
            setRejectionConfig({
              rejectionLimit: json.data.rejectionConfig.rejectionLimit ?? 3,
              deductionAmount: json.data.rejectionConfig.deductionAmount ?? 50,
            });
          }
          if (json.data.taxConfig) setTaxConfig(json.data.taxConfig);
          if (json.data.jobPostingConfig) setJobPostingConfig(json.data.jobPostingConfig);
        }
      } catch (err: any) {
        toast.error('Error', err?.message || 'Failed to load charges & tax settings');
      } finally {
        setIsLoading(false);
      }
    };
    fetchConfig();
  }, [toast]);

  const handleReset = () => {
    setUserReferConfig(DEFAULT_USER_REFER_CONFIG);
    setDriverReferConfig(DEFAULT_DRIVER_REFER_CONFIG);
    setRejectionConfig(DEFAULT_REJECTION_CONFIG);
    setTaxConfig(DEFAULT_TAX_CONFIG);
    setJobPostingConfig(DEFAULT_JOB_POSTING_CONFIG);
    toast.info('Settings Reset', 'All referral, rejection, tax, and job posting settings have been reset to defaults.');
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await fetch('/api/admin/charges-limits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userReferConfig,
          driverReferConfig,
          rejectionConfig,
          taxConfig,
          jobPostingConfig,
        }),
      });
      const json = await res.json();
      if (json.success) {
        const driverGstLabel = taxConfig.driverBookingGstEnabled
          ? `${taxConfig.driverBookingGstPercentage}%`
          : 'Disabled';
        const valetGstLabel = taxConfig.valetParkingGstEnabled
          ? `${taxConfig.valetParkingGstPercentage}%`
          : 'Disabled';
        toast.success(
          'Settings Saved',
          `Saved! Driver GST: ${driverGstLabel}, Valet GST: ${valetGstLabel}, Job Fee: ₹${jobPostingConfig.postingFee}.`
        );
      } else {
        toast.error('Error', json.message || 'Failed to save settings');
      }
    } catch (err: any) {
      toast.error('Error', err?.message || 'Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-xs text-slate-500 gap-2.5">
        <RefreshCw className="w-5 h-5 animate-spin text-primary" />
        <span>Loading charges, limits & Tax/GST settings...</span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="card-white flex items-center justify-between gap-3 p-3 sm:p-4">
        <div>
          <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            Charges & Limits Configuration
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

      {/* Card 1: Combined Refer & Earn Card (Left: User to User, Right: Driver to Driver) */}
      <div className="card-white p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-100">
            <Gift className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 tracking-tight">
              Refer & Earn Settings
            </h3>
          </div>
        </div>

        {/* 2-Column Split: Left Side = User to User, Right Side = Driver to Driver */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:divide-x lg:divide-slate-200/80">
          {/* Left Side: User to User Refer & Earn */}
          <div className="space-y-4 lg:pr-8">
            <div className="flex items-center justify-center gap-2 pb-1 text-center">
              <div className="w-6 h-6 rounded-md bg-emerald-100/70 text-emerald-800 flex items-center justify-center shrink-0">
                <Users className="w-3.5 h-3.5" />
              </div>
              <h4 className="text-xs font-semibold text-slate-800 uppercase tracking-wider">
                User to User Refer & Earn
              </h4>
            </div>

            <div className="space-y-3.5">
              {/* Flex Row: Referrer Payout & Friend Bonus */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* User Referrer Payout */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 block">
                    Referrer Payout Amount (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={userReferConfig.referrerReward}
                    onChange={(e) =>
                      setUserReferConfig({ ...userReferConfig, referrerReward: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-600 shadow-2xs"
                  />
                </div>

                {/* Referred Friend Bonus */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 block">
                    Referred Friend Bonus (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={userReferConfig.refereeReward}
                    onChange={(e) =>
                      setUserReferConfig({ ...userReferConfig, refereeReward: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-600 shadow-2xs"
                  />
                </div>


                {/* Completed Bookings to Unlock */}
                <div className="space-y-1.5 sm:col-span-1">
                  <label className="text-xs font-semibold text-slate-700 block">
                    Completed Bookings to Unlock
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={userReferConfig.requiredBookings}
                    onChange={(e) =>
                      setUserReferConfig({ ...userReferConfig, requiredBookings: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-600 shadow-2xs"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right Side: Driver to Driver Refer & Earn */}
          <div className="space-y-4 lg:pl-8">
            <div className="flex items-center justify-center gap-2 pb-1 text-center">
              <div className="w-6 h-6 rounded-md bg-sky-100/70 text-sky-800 flex items-center justify-center shrink-0">
                <Car className="w-3.5 h-3.5" />
              </div>
              <h4 className="text-xs font-semibold text-slate-800 uppercase tracking-wider">
                Driver to Driver Refer & Earn
              </h4>
            </div>

            <div className="space-y-3.5">
              {/* Flex Row: Driver Referrer Payout & Joining Bonus */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Driver Referrer Payout */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 block">
                    Driver Referrer Payout (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={driverReferConfig.referrerReward}
                    onChange={(e) =>
                      setDriverReferConfig({ ...driverReferConfig, referrerReward: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-600 shadow-2xs"
                  />
                </div>

                {/* Referred Driver Joining Bonus */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 block">
                    New Driver Joining Bonus (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={driverReferConfig.refereeReward}
                    onChange={(e) =>
                      setDriverReferConfig({ ...driverReferConfig, refereeReward: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-600 shadow-2xs"
                  />
                </div>

                {/* Completed Trips to Unlock */}
                <div className="space-y-1.5 sm:col-span-1">
                  <label className="text-xs font-semibold text-slate-700 block">
                    Completed Trips to Unlock
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={driverReferConfig.requiredTrips}
                    onChange={(e) =>
                      setDriverReferConfig({ ...driverReferConfig, requiredTrips: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-600 shadow-2xs"
                  />
                </div>
              </div>


            </div>
          </div>
        </div>
      </div>

      {/* Bottom 2-Column Grid: Driver Rejection & Tax/GST */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Card 2: Driver Rejection Limit & Final Deduction Percentage */}
        <div className="card-white p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0 border border-amber-100">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Driver Rejection &amp; Deductions
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            {/* Driver Daily Rejection Limit */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Driver Daily Rejection Limit
              </label>
              <input
                type="number"
                min={0}
                disabled
                value={rejectionConfig.rejectionLimit}
                onChange={(e) =>
                  setRejectionConfig({ ...rejectionConfig, rejectionLimit: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-600 shadow-2xs disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
              />
            </div>

            {/* Final Rejection Deduction Price */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Final Rejection Deduction (₹)
              </label>
              <input
                type="number"
                min={0}
                value={rejectionConfig.deductionAmount}
                onChange={(e) =>
                  setRejectionConfig({
                    ...rejectionConfig,
                    deductionAmount: Math.max(0, Number(e.target.value)),
                  })
                }
                className="w-full px-3 py-2 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-600 shadow-2xs"
              />
            </div>
          </div>
        </div>

        {/* Card 3: Tax & GST Configuration */}
        <div className="card-white p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2.5 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-100">
                <Receipt className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Tax &amp; GST Settings
                </h3>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            {/* Driver Booking GST */}
            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-slate-900 block">Driver Booking GST</span>
                  <span
                    className={`text-[10.5px] font-bold ${taxConfig.driverBookingGstEnabled ? 'text-emerald-700' : 'text-slate-500'
                      }`}
                  >
                    {taxConfig.driverBookingGstEnabled ? 'Enabled' : 'Disabled'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setTaxConfig((prev) => ({
                      ...prev,
                      driverBookingGstEnabled: !prev.driverBookingGstEnabled,
                    }))
                  }
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer shrink-0 ${taxConfig.driverBookingGstEnabled ? 'bg-emerald-600' : 'bg-slate-300'
                    }`}
                  aria-label="Toggle Driver Booking GST"
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform shadow-xs ${taxConfig.driverBookingGstEnabled ? 'translate-x-4.5' : 'translate-x-1'
                      }`}
                  />
                </button>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700 block">
                  GST Percentage (%)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    disabled={!taxConfig.driverBookingGstEnabled}
                    value={taxConfig.driverBookingGstPercentage}
                    onChange={(e) =>
                      setTaxConfig({
                        ...taxConfig,
                        driverBookingGstPercentage: Math.max(0, Math.min(100, Number(e.target.value))),
                      })
                    }
                    className="w-full px-3 py-2 text-xs font-bold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-600 shadow-2xs pr-8 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                  />
                  <Percent className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-2.5" />
                </div>
              </div>
            </div>

            {/* Valet Parking GST */}
            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-slate-900 block">Valet Parking GST</span>
                  <span
                    className={`text-[10.5px] font-bold ${taxConfig.valetParkingGstEnabled ? 'text-emerald-700' : 'text-slate-500'
                      }`}
                  >
                    {taxConfig.valetParkingGstEnabled ? 'Enabled' : 'Disabled'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setTaxConfig((prev) => ({
                      ...prev,
                      valetParkingGstEnabled: !prev.valetParkingGstEnabled,
                    }))
                  }
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer shrink-0 ${taxConfig.valetParkingGstEnabled ? 'bg-emerald-600' : 'bg-slate-300'
                    }`}
                  aria-label="Toggle Valet Parking GST"
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform shadow-xs ${taxConfig.valetParkingGstEnabled ? 'translate-x-4.5' : 'translate-x-1'
                      }`}
                  />
                </button>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700 block">
                  GST Percentage (%)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    disabled={!taxConfig.valetParkingGstEnabled}
                    value={taxConfig.valetParkingGstPercentage}
                    onChange={(e) =>
                      setTaxConfig({
                        ...taxConfig,
                        valetParkingGstPercentage: Math.max(0, Math.min(100, Number(e.target.value))),
                      })
                    }
                    className="w-full px-3 py-2 text-xs font-bold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-600 shadow-2xs pr-8 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                  />
                  <Percent className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-2.5" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Card 4: Job Posting Prices */}
        <div className="card-white p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0 border border-indigo-100">
              <Briefcase className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Job Posting Price
              </h3>
            </div>
          </div>

          <div className="max-w-xs pt-1">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Job Posting Amount (₹)
              </label>
              <input
                type="number"
                min={0}
                value={jobPostingConfig.postingFee}
                onChange={(e) =>
                  setJobPostingConfig({
                    postingFee: Math.max(0, Number(e.target.value)),
                  })
                }
                className="w-full px-3 py-2 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-600 shadow-2xs"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

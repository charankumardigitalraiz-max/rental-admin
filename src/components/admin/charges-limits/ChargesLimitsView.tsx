'use client';

import React, { useState } from 'react';
import { useToast } from '@/context/ToastContext';
import {
  Save,
  RefreshCw,
  Gift,
  Users,
  Car,
  AlertTriangle,
  Percent,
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
  deductionPercentage: number; // Final rejection deduction percentage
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
  deductionPercentage: 10,
};

export default function ChargesLimitsView() {
  const { toast } = useToast();
  const [userReferConfig, setUserReferConfig] = useState<UserReferConfig>(DEFAULT_USER_REFER_CONFIG);
  const [driverReferConfig, setDriverReferConfig] = useState<DriverReferConfig>(DEFAULT_DRIVER_REFER_CONFIG);
  const [rejectionConfig, setRejectionConfig] = useState<DriverRejectionConfig>(DEFAULT_REJECTION_CONFIG);
  const [isSaving, setIsSaving] = useState(false);

  const handleReset = () => {
    setUserReferConfig(DEFAULT_USER_REFER_CONFIG);
    setDriverReferConfig(DEFAULT_DRIVER_REFER_CONFIG);
    setRejectionConfig(DEFAULT_REJECTION_CONFIG);
    toast.info('Settings Reset', 'All referral and driver rejection settings have been reset to defaults.');
  };

  const handleSave = () => {
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      toast.success(
        'Settings Saved',
        `User Referral (₹${userReferConfig.referrerReward}/₹${userReferConfig.refereeReward}), Driver Referral (₹${driverReferConfig.referrerReward}/₹${driverReferConfig.refereeReward}), Rejections (Limit: ${rejectionConfig.rejectionLimit}, ${rejectionConfig.deductionPercentage}%).`
      );
    }, 500);
  };

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between gap-3 bg-white p-3 sm:p-4 rounded-xl border border-slate-200/80 shadow-2xs">
        <div>
          <h2 className="text-xs font-semibold text-slate-800 uppercase tracking-wider">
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
      <div className="bg-white rounded-xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs space-y-5">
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

      {/* Card 2: Driver Rejection Limit & Final Deduction Percentage */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs space-y-4 max-w-xl">
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
          <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0 border border-amber-100">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 tracking-tight">
              Driver Rejection & Deductions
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
              value={rejectionConfig.rejectionLimit}
              onChange={(e) =>
                setRejectionConfig({ ...rejectionConfig, rejectionLimit: Number(e.target.value) })
              }
              className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-600 shadow-2xs"
            />
          </div>

          {/* Final Rejection Deduction Percentage */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 block">
              Final Rejection Deduction (%)
            </label>
            <div className="relative">
              <input
                type="number"
                min={0}
                max={100}
                value={rejectionConfig.deductionPercentage}
                onChange={(e) =>
                  setRejectionConfig({
                    ...rejectionConfig,
                    deductionPercentage: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-600 shadow-2xs pr-8"
              />
              <Percent className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

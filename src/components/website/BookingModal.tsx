'use client';

import React from 'react';
import { Car, Crown, Smartphone, Phone, X } from 'lucide-react';

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  serviceType?: string;
  initialData?: any;
}

const APP_LINKS = {
  user: {
    android:
      process.env.NEXT_PUBLIC_USER_ANDROID_APP_URL ||
      'https://play.google.com/store/apps',
    ios:
      process.env.NEXT_PUBLIC_USER_IOS_APP_URL ||
      'https://apps.apple.com',
  },
  driver: {
    android:
      process.env.NEXT_PUBLIC_DRIVER_ANDROID_APP_URL ||
      'https://play.google.com/store/apps',
    ios:
      process.env.NEXT_PUBLIC_DRIVER_IOS_APP_URL ||
      'https://apps.apple.com',
  },
};

function GooglePlayIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M3.61 1.814L13.793 12 3.61 22.186a1.75 1.75 0 0 1-.61-1.34V3.154c0-.517.224-.995.61-1.34zm1.418-.94l11.27 6.453-2.505 2.505L5.028.874zm12.567 7.196l2.893 1.656c.95.544.95 1.998 0 2.542l-2.893 1.656-2.77-2.77 2.77-3.084zm-1.297 6.578l-11.27 6.454 8.765-8.959 2.505 2.505z" />
    </svg>
  );
}

function AppleLogoIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
    </svg>
  );
}

export default function BookingModal({
  isOpen,
  onClose,
  serviceType = 'local',
}: BookingModalProps) {
  if (!isOpen) return null;

  const serviceSubtitle =
    serviceType === 'valet'
      ? 'Book event valet teams & chauffeurs seamlessly from our mobile app.'
      : serviceType === 'outstation'
        ? 'Schedule outstation highway chauffeurs with live tracking & OTP safety.'
        : 'Book verified acting drivers in 60 seconds with live GPS tracking.';

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white text-slate-900 rounded-2xl border border-stone-200 max-w-2xl w-full p-6 sm:p-8 relative shadow-2xl text-left my-8 overflow-hidden"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 hover:bg-stone-100 p-2 rounded-full transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Clean Editorial Header */}
        <div className="pr-10 mb-6">
          <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9c7f56] mb-1.5">
            {serviceType === 'valet' ? (
              <Crown className="w-3.5 h-3.5" />
            ) : (
              <Smartphone className="w-3.5 h-3.5" />
            )}
            <span>DRIVONIX Mobile</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-semibold text-[#023526] tracking-tight">
            Download the App to Book
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 leading-relaxed">
            {serviceSubtitle}
          </p>
        </div>

        {/* Side-by-Side App Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Customer / User App */}
          <div className="rounded-xl border border-stone-200 bg-[#faf8f5] p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="w-10 h-10 rounded-xl bg-[#023526] text-[#e3cca8] flex items-center justify-center mb-3.5">
                <Smartphone className="w-5 h-5" />
              </div>
              <h4 className="text-base font-semibold text-[#023526]">
                User App
              </h4>
              <p className="text-xs text-slate-600 font-medium mt-1 leading-relaxed">
                For customers booking hourly, outstation &amp; event valet drivers.
              </p>
            </div>

            <div className="space-y-2.5 pt-1">
              <a
                href={APP_LINKS.user.android}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-xl bg-[#023526] hover:bg-[#034432] px-4 py-2.5 text-white transition-colors"
              >
                <GooglePlayIcon className="w-4 h-4 text-[#e3cca8] shrink-0" />
                <span className="leading-tight">
                  <span className="block text-[9px] uppercase tracking-wider text-[#e3cca8]">
                    Get it on
                  </span>
                  <span className="block text-xs font-semibold">Google Play</span>
                </span>
              </a>

              <a
                href={APP_LINKS.user.ios}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-xl bg-white hover:bg-stone-50 border border-stone-300 hover:border-[#023526] px-4 py-2.5 text-[#023526] transition-colors"
              >
                <AppleLogoIcon className="w-4 h-4 text-[#023526] shrink-0" />
                <span className="leading-tight">
                  <span className="block text-[9px] uppercase tracking-wider text-slate-500">
                    Download on the
                  </span>
                  <span className="block text-xs font-semibold">App Store</span>
                </span>
              </a>
            </div>
          </div>

          {/* Driver Partner App */}
          <div className="rounded-xl border border-stone-200 bg-[#faf8f5] p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="w-10 h-10 rounded-xl bg-white border border-stone-200 text-[#023526] flex items-center justify-center mb-3.5 shadow-2xs">
                <Car className="w-5 h-5" />
              </div>
              <h4 className="text-base font-semibold text-[#023526]">
                Driver App
              </h4>
              <p className="text-xs text-slate-600 font-medium  mt-1 leading-relaxed">
                For verified drivers accepting rides, managing schedules &amp; earnings.
              </p>
            </div>

            <div className="space-y-2.5 pt-1">
              <a
                href={APP_LINKS.driver.android}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-xl bg-[#023526] hover:bg-[#034432] px-4 py-2.5 text-white transition-colors"
              >
                <GooglePlayIcon className="w-4 h-4 text-[#e3cca8] shrink-0" />
                <span className="leading-tight">
                  <span className="block text-[9px] uppercase tracking-wider text-[#e3cca8]">
                    Get it on
                  </span>
                  <span className="block text-xs font-semibold">Google Play</span>
                </span>
              </a>

              <a
                href={APP_LINKS.driver.ios}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-xl bg-white hover:bg-stone-50 border border-stone-300 hover:border-[#023526] px-4 py-2.5 text-[#023526] transition-colors"
              >
                <AppleLogoIcon className="w-4 h-4 text-[#023526] shrink-0" />
                <span className="leading-tight">
                  <span className="block text-[9px] uppercase tracking-wider text-slate-500">
                    Download on the
                  </span>
                  <span className="block text-xs font-semibold">App Store</span>
                </span>
              </a>
            </div>
          </div>
        </div>

        {/* Clean Minimal Footer */}
        <div className="-mx-6 -mb-6 sm:-mx-8 sm:-mb-8 mt-6 px-6 sm:px-8 py-3.5 bg-[#faf8f5] border-t border-stone-200/80 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-slate-500">Need immediate dispatch assistance?</span>
          <a
            href="tel:+917799667934"
            className="inline-flex items-center gap-1.5 font-semibold text-[#023526] hover:underline tabular-nums"
          >
            <Phone className="w-3.5 h-3.5 text-[#9c7f56]" />
            <span>+91 77996 67934</span>
          </a>
        </div>
      </div>
    </div>
  );
}

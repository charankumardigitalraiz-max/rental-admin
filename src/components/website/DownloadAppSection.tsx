'use client';

import React from 'react';
import { Car, Check, MapPin, Navigation, ShieldCheck, Smartphone, Star } from 'lucide-react';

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

function GooglePlayIcon({ className = 'size-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M3.61 1.814L13.793 12 3.61 22.186a1.75 1.75 0 0 1-.61-1.34V3.154c0-.517.224-.995.61-1.34zm1.418-.94l11.27 6.453-2.505 2.505L5.028.874zm12.567 7.196l2.893 1.656c.95.544.95 1.998 0 2.542l-2.893 1.656-2.77-2.77 2.77-3.084zm-1.297 6.578l-11.27 6.454 8.765-8.959 2.505 2.505z" />
    </svg>
  );
}

function AppleLogoIcon({ className = 'size-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
    </svg>
  );
}

const APP_FEATURES = [
  'Live GPS chauffeur tracking & family route sharing',
  '60-second repeat booking with saved locations',
  'OTP-verified trip start, 24/7 SOS & instant GST invoices',
  'Dedicated Driver Partner app for trip alerts & daily earnings',
];

export default function DownloadAppSection() {
  return (
    <section id="download-app" className="bg-white py-20 sm:py-12">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-16">
          {/* Left Column: Clean Editorial Copy & Store CTAs */}
          <div>
            <p className="eyebrow-label text-[#9c7f56]">DRIVONIX Mobile App</p>
            <h2 className="mt-2.5 text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-[-0.025em] leading-[1.12] text-[#023526]">
              Your personal chauffeur,{' '}
              <span className="bg-gradient-to-r from-[#023526] via-[#8c6d43] to-[#c5a880] bg-clip-text text-transparent">
                in your pocket.
              </span>
            </h2>
            <p className="mt-3.5 text-sm sm:text-base text-slate-600 max-w-lg leading-relaxed">
              Book verified acting drivers, schedule highway trips, or join as a driver partner — dedicated apps for both customers and drivers. Enjoy instant dispatch, OTP-verified trip starts, live GPS tracking, and transparent earnings available 24/7.
            </p>

            {/* <ul className="mt-7 space-y-3.5">
              {APP_FEATURES.map((feature) => (
                <li key={feature} className="flex items-center gap-3 text-sm text-[#023526]">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#023526] text-[#e3cca8]">
                    <Check className="size-3.5" strokeWidth={2.75} />
                  </span>
                  <span className="font-medium text-slate-700">{feature}</span>
                </li>
              ))}
            </ul> */}

            {/* User App & Driver App Download Cards */}
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* User App */}
              <div className="rounded-2xl border border-stone-200 bg-[#faf8f5] p-4 space-y-3">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-8 place-items-center rounded-lg bg-[#023526] text-[#e3cca8] shrink-0">
                    <Smartphone className="size-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-[#023526] leading-tight">
                      User App
                    </h3>
                    <p className="text-[11px] text-slate-500">For Customers</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <a
                    href={APP_LINKS.user.android}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 rounded-xl bg-[#023526] hover:bg-[#034432] px-3.5 py-2 text-white transition-colors"
                  >
                    <GooglePlayIcon className="size-4 text-[#e3cca8] shrink-0" />
                    <span className="text-left leading-tight">
                      <span className="block text-[8.5px] font-semibold uppercase tracking-[0.14em] text-[#e3cca8]">
                        Get it on
                      </span>
                      <span className="block text-xs font-semibold">Google Play</span>
                    </span>
                  </a>

                  <a
                    href={APP_LINKS.user.ios}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 rounded-xl border border-stone-300 bg-white hover:border-[#023526] px-3.5 py-2 text-[#023526] transition-colors"
                  >
                    <AppleLogoIcon className="size-4 text-[#023526] shrink-0" />
                    <span className="text-left leading-tight">
                      <span className="block text-[8.5px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                        Download on the
                      </span>
                      <span className="block text-xs font-semibold">App Store</span>
                    </span>
                  </a>
                </div>
              </div>

              {/* Driver App */}
              <div className="rounded-2xl border border-stone-200 bg-[#faf8f5] p-4 space-y-3">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-8 place-items-center rounded-lg bg-white border border-stone-200 text-[#023526] shrink-0">
                    <Car className="size-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-[#023526] leading-tight">
                      Driver App
                    </h3>
                    <p className="text-[11px] text-slate-500">For Driver Partners</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <a
                    href={APP_LINKS.driver.android}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 rounded-xl bg-[#023526] hover:bg-[#034432] px-3.5 py-2 text-white transition-colors"
                  >
                    <GooglePlayIcon className="size-4 text-[#e3cca8] shrink-0" />
                    <span className="text-left leading-tight">
                      <span className="block text-[8.5px] font-semibold uppercase tracking-[0.14em] text-[#e3cca8]">
                        Get it on
                      </span>
                      <span className="block text-xs font-semibold">Google Play</span>
                    </span>
                  </a>

                  <a
                    href={APP_LINKS.driver.ios}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 rounded-xl border border-stone-300 bg-white hover:border-[#023526] px-3.5 py-2 text-[#023526] transition-colors"
                  >
                    <AppleLogoIcon className="size-4 text-[#023526] shrink-0" />
                    <span className="text-left leading-tight">
                      <span className="block text-[8.5px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                        Download on the
                      </span>
                      <span className="block text-xs font-semibold">App Store</span>
                    </span>
                  </a>
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-2 text-xs text-slate-500">
              <div className="flex items-center gap-0.5">
                {Array.from({ length: 5 }, (_, i) => (
                  <Star key={i} className="size-3.5 fill-[#c5a880] text-[#c5a880]" />
                ))}
              </div>
              <span className="font-semibold text-[#023526]">4.9 Rating</span>
              <span>· Free on iOS &amp; Android</span>
            </div>
          </div>

          {/* Right Column: Clean Minimalist Phone Showcase */}
          <div className="relative mx-auto flex w-full max-w-md items-center justify-center">
            {/* Soft Warm Architectural Backdrop */}
            <div className="absolute inset-x-6 inset-y-8 rounded-[2.5rem] bg-[#f7f4ee] border border-[#c5a880]/25 pointer-events-none" />

            {/* Phone Frame */}
            <div className="relative w-[280px] sm:w-[300px] min-h-[460px] flex flex-col justify-between rounded-[2.75rem] border-[6px] border-[#023526] bg-[#faf8f5] p-5 shadow-[0_28px_65px_-18px_rgba(2,53,38,0.28)]">
              <div>
                {/* Top Speaker / Dynamic Island */}
                <div className="mx-auto mb-5 h-4 w-20 rounded-full bg-[#023526]" />

                {/* App Header */}
                <div className="flex items-center justify-between px-1">
                  <div>
                    <p className="text-[10px] font-semibold tracking-[0.2em] text-[#9c7f56] uppercase">
                      DRIVONIX
                    </p>
                    <p className="text-sm font-semibold text-[#023526]">Live Chauffeur</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[10px] font-semibold text-[#023526]">
                    <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    14 mins
                  </span>
                </div>

                {/* Active Trip Card */}
                <div className="mt-5 rounded-2xl bg-[#023526] p-4 text-white">
                  <div className="flex items-center justify-between text-[11px] text-[#e3cca8]">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Navigation className="size-3.5" /> En Route to Pickup
                    </span>
                    <span className="font-semibold tracking-widest text-white">PIN 4829</span>
                  </div>

                  <div className="mt-4 flex items-center gap-3 border-t border-white/10 pt-3.5">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#c5a880] text-[#023526] text-xs font-bold">
                      RK
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate">Rajesh K.</p>
                      <p className="text-[10.5px] text-[#f7f4ee]/70">4.9★ · Police Verified</p>
                    </div>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="mt-4 space-y-2.5">
                  <div className="flex items-center justify-between rounded-xl border border-stone-200/80 bg-white px-3.5 py-3">
                    <span className="flex items-center gap-2 text-xs font-medium text-[#023526]">
                      <MapPin className="size-3.5 text-[#9c7f56]" />
                      Acting Driver
                    </span>
                    <span className="text-[10px] font-semibold text-[#9c7f56]">Book Now</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-stone-200/80 bg-white px-3.5 py-3">
                    <span className="flex items-center gap-2 text-xs font-medium text-[#023526]">
                      <Car className="size-3.5 text-[#9c7f56]" />
                      Outstation Trip
                    </span>
                    <span className="text-[10px] font-semibold text-[#9c7f56]">Schedule</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-stone-200/80 bg-white px-3.5 py-3">
                    <span className="flex items-center gap-2 text-xs font-medium text-[#023526]">
                      <ShieldCheck className="size-3.5 text-[#9c7f56]" />
                      Event Valet
                    </span>
                    <span className="text-[10px] font-semibold text-[#9c7f56]">Request</span>
                  </div>
                </div>
              </div>

              {/* Bottom Home Indicator */}
              <div className="mx-auto mt-5 h-1 w-24 rounded-full bg-[#023526]/20" />
            </div>

            {/* Subtle Floating Badge */}
            <div className="absolute -bottom-3 right-2 sm:right-6 rounded-2xl border border-[#c5a880]/40 bg-[#023526] px-4 py-3 text-white shadow-elegant">
              <p className="text-xs font-semibold text-[#e3cca8]">50K+ Rides</p>
              <p className="text-[10px] text-[#f7f4ee]/75">Booked via App</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

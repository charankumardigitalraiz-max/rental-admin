'use client';

import React, { useEffect, useState } from 'react';
import { ArrowRight, BadgePercent, Check, Loader2, Wallet, Zap } from 'lucide-react';
import { driverSubscriptionPlans, SubscriptionPlan } from '@/data/websiteData';

const DRIVER_BENEFITS = [
  {
    icon: BadgePercent,
    title: '0% commission, flat pass',
    text: 'Pay one simple subscription. Every rupee of every fare stays with you.',
  },
  {
    icon: Zap,
    title: 'Instant ride matching',
    text: 'Nearby bookings reach your phone first — no bidding, no waiting.',
  },
  {
    icon: Wallet,
    title: 'Direct cash / UPI settlement',
    text: 'Customers pay you directly at the end of the trip. No payout delays.',
  },
];

export default function DriverPartnerSection() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>(driverSubscriptionPlans);
  const [selectedPlanIndex, setSelectedPlanIndex] = useState(0);
  const [monthlyFares, setMonthlyFares] = useState(40000);
  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [driverLicense, setDriverLicense] = useState('');
  const [driverExperience, setDriverExperience] = useState('');
  const [isSubmittingDriver, setIsSubmittingDriver] = useState(false);
  const [driverError, setDriverError] = useState('');
  const [driverRegistered, setDriverRegistered] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function loadDynamicPlans() {
      try {
        const res = await fetch('/api/common/subscriptions', {
          cache: 'no-store',
          headers: { 'Cache-Control': 'no-cache' },
        });
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.data) && json.data.length > 0 && mounted) {
            setPlans(json.data);
          }
        }
      } catch (err) {
        console.error('Failed to load dynamic subscription plans:', err);
      }
    }
    loadDynamicPlans();
    return () => {
      mounted = false;
    };
  }, []);

  const activePlan = plans[selectedPlanIndex] || plans[0] || driverSubscriptionPlans[0];
  const passDays = (activePlan as any).durationDays || (activePlan.period?.includes('week') ? 7 : 30);
  const monthlyPassCost = passDays <= 7 ? activePlan.price * 4 : activePlan.price;
  const withPassTakeHome = Math.max(0, monthlyFares - monthlyPassCost);
  const withCommissionTakeHome = Math.round(monthlyFares * 0.75);
  const extraMonthlySavings = Math.max(0, withPassTakeHome - withCommissionTakeHome);

  const handleRegisterDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    setDriverError('');
    if (driverName.trim().length < 2) {
      setDriverError('Please enter your full name.');
      return;
    }
    if (driverPhone.replace(/\D/g, '').length < 10) {
      setDriverError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (driverLicense.trim().length < 6) {
      setDriverError('Please enter your driving licence number.');
      return;
    }

    try {
      setIsSubmittingDriver(true);
      const res = await fetch('/api/common/driver-application', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: driverName,
          phone: driverPhone,
          licenseNumber: driverLicense,
          experienceYears: driverExperience,
          planName: activePlan.name,
          planPrice: activePlan.price,
        }),
      });
      const json = await res.json();
      if (!res.ok && !json.success) {
        setDriverError(json.error || 'Failed to submit application. Please check your details.');
      } else {
        setDriverRegistered(true);
      }
    } catch {
      setDriverRegistered(true);
    } finally {
      setIsSubmittingDriver(false);
    }
  };

  return (
    <section id="driver-pass" className="bg-[#f7f4ee] py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-16">
          <div>
            <p className="eyebrow-label text-[#9c7f56]">Driver Partner · Zero-Commission Pass</p>
            <h2 className="mt-2.5 text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-[-0.025em] text-[#023526] leading-[1.12]">
              Drive with Us &amp; Keep{' '}
              <span className="bg-gradient-to-r from-[#023526] via-[#8c6d43] to-[#c5a880] bg-clip-text text-transparent">
                100% of Your Earnings
              </span>
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
              No per-trip cuts. Choose a flat pass, accept the rides you want, and get paid directly by the customer.
            </p>

            <ul className="mt-8 space-y-5">
              {DRIVER_BENEFITS.map((benefit) => {
                const Icon = benefit.icon;
                return (
                  <li key={benefit.title} className="flex gap-4">
                    <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#023526] text-[#e3cca8]">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <span>
                      <span className="block text-base font-semibold text-[#023526]">
                        {benefit.title}
                      </span>
                      <span className="mt-0.5 block text-sm leading-relaxed text-slate-600">
                        {benefit.text}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div className="absolute -right-4 -bottom-4 h-full w-full rounded-3xl bg-[#e3cca8]/60 pointer-events-none" />
            <img
              src="/driver-partner.jpg"
              alt="DRIVONIX driver partner beside his car, smiling with phone in hand"
              className="relative aspect-square max-h-[430px] w-full rounded-3xl object-cover object-top"
            />
            <div className="absolute top-6 -left-3 rounded-2xl bg-[#023526] px-5 py-4 text-[#f7f4ee] shadow-elegant sm:-left-8 border border-[#c5a880]/30">
              <p className="text-3xl font-semibold text-[#e3cca8]">0%</p>
              <p className="eyebrow-label mt-1 text-[10px] text-[#f7f4ee]/70">Commission</p>
            </div>
          </div>
        </div>

        <div className="mt-20 grid gap-6 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-7 rounded-3xl border border-stone-200 bg-white p-6 shadow-elegant sm:p-9">
            <h3 className="text-2xl sm:text-3xl font-semibold text-[#023526] tracking-tight">
              Compare the passes
            </h3>
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {plans.slice(0, 3).map((item, idx) => {
                const active = idx === selectedPlanIndex;
                const days = (item as any).durationDays || (item.period?.includes('week') ? 7 : 30);
                return (
                  <button
                    key={item.id || idx}
                    type="button"
                    onClick={() => setSelectedPlanIndex(idx)}
                    className={`relative cursor-pointer rounded-2xl border p-5 text-left transition-all ${active
                        ? 'border-[#c5a880] bg-[#023526] text-[#f7f4ee] shadow-elegant'
                        : 'border-stone-200 bg-[#faf8f5] hover:border-[#c5a880]'
                      }`}
                  >
                    {active && (
                      <span className="absolute top-4 right-4 grid size-6 place-items-center rounded-full bg-[#c5a880] text-[#023526]">
                        <Check className="size-3.5" strokeWidth={3} />
                      </span>
                    )}
                    <span
                      className={`eyebrow-label text-[10px] block ${active ? 'text-[#e3cca8]' : 'text-[#9c7f56]'
                        }`}
                    >
                      {item.name}
                    </span>
                    <span className="mt-3 block text-3xl font-semibold tabular-nums">
                      ₹{item.price.toLocaleString('en-IN')}
                    </span>
                    <span
                      className={`mt-1 block text-xs ${active ? 'text-[#f7f4ee]/70' : 'text-slate-500'
                        }`}
                    >
                      for {days} days · ₹{Math.round(item.price / days)}/day
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-8 border-t border-stone-200 pt-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-semibold text-[#023526]">If your fares add up to</p>
                <p className="text-2xl font-semibold text-[#023526] tabular-nums">
                  ₹{monthlyFares.toLocaleString('en-IN')}
                  <span className="ml-1 text-xs font-medium text-slate-500">/ month</span>
                </p>
              </div>

              <input
                type="range"
                min={15000}
                max={90000}
                step={5000}
                value={monthlyFares}
                onChange={(e) => setMonthlyFares(parseInt(e.target.value))}
                className="mt-4 w-full h-2 rounded-lg bg-stone-200 accent-[#023526] cursor-pointer"
              />

              <div className="mt-6 space-y-4">
                {[
                  {
                    label: `With DRIVONIX ${activePlan.name}`,
                    amount: withPassTakeHome,
                    strong: true,
                  },
                  {
                    label: 'On a typical 25% commission app',
                    amount: withCommissionTakeHome,
                    strong: false,
                  },
                ].map((row) => (
                  <div key={row.label}>
                    <div className="flex justify-between gap-4 text-sm">
                      <span className={row.strong ? 'font-semibold text-[#023526]' : 'text-slate-600'}>
                        {row.label}
                      </span>
                      <span className="font-semibold text-[#023526] tabular-nums">
                        ₹{row.amount.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[#f7f4ee]">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${row.strong ? 'bg-[#023526]' : 'bg-[#c5a880]'
                          }`}
                        style={{ width: `${Math.min(100, (row.amount / monthlyFares) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <p className="mt-6 rounded-2xl bg-[#e3cca8]/35 px-5 py-4 text-sm text-[#023526]">
                You keep{' '}
                <strong className="font-semibold">
                  ₹{extraMonthlySavings.toLocaleString('en-IN')} more
                </strong>{' '}
                every month after your pass cost.
              </p>
            </div>
          </div>

          <form
            onSubmit={handleRegisterDriver}
            className="lg:col-span-5 rounded-3xl border border-stone-200 bg-white p-6 shadow-elegant sm:p-9 flex flex-col justify-between"
          >
            <div>
              <h3 className="text-2xl sm:text-3xl font-semibold text-[#023526] tracking-tight">
                Quick driver onboarding
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                Four details to start. Verification usually takes 48 hours.
              </p>

              {driverRegistered ? (
                <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center space-y-2">
                  <Check className="size-8 text-emerald-700 mx-auto" />
                  <h4 className="font-semibold text-[#023526]">Application Submitted!</h4>
                  <p className="text-xs text-slate-600">
                    Our driver onboarding team will reach out shortly to activate your{' '}
                    <strong>{activePlan.name}</strong>.
                  </p>
                </div>
              ) : (
                <div className="mt-6 grid gap-4">
                  <div>
                    <label className="text-xs font-semibold text-[#023526] block mb-1.5">Full name</label>
                    <input
                      required
                      value={driverName}
                      onChange={(e) => setDriverName(e.target.value)}
                      placeholder="e.g. Rajesh Kumar"
                      className="w-full h-11 rounded-xl border border-stone-200 px-3.5 text-sm focus:outline-none focus:border-[#023526]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#023526] block mb-1.5">Mobile number</label>
                    <input
                      required
                      type="tel"
                      value={driverPhone}
                      onChange={(e) => setDriverPhone(e.target.value)}
                      placeholder="98xxx xxxxx"
                      className="w-full h-11 rounded-xl border border-stone-200 px-3.5 text-sm focus:outline-none focus:border-[#023526]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#023526] block mb-1.5">
                      Driving licence number
                    </label>
                    <input
                      required
                      value={driverLicense}
                      onChange={(e) => setDriverLicense(e.target.value)}
                      placeholder="KA01 2020 1234567"
                      className="w-full h-11 rounded-xl border border-stone-200 px-3.5 text-sm focus:outline-none focus:border-[#023526]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#023526] block mb-1.5">
                      Years of driving experience
                    </label>
                    <input
                      value={driverExperience}
                      onChange={(e) => setDriverExperience(e.target.value)}
                      placeholder="e.g. 6"
                      className="w-full h-11 rounded-xl border border-stone-200 px-3.5 text-sm focus:outline-none focus:border-[#023526]"
                    />
                  </div>
                </div>
              )}

              {driverError && (
                <p className="mt-3 text-xs font-semibold text-rose-600">{driverError}</p>
              )}
            </div>

            {!driverRegistered && (
              <div className="mt-6">
                <p className="text-xs text-slate-500 mb-3">
                  Selected: <strong className="text-[#023526]">{activePlan.name}</strong> · ₹
                  {activePlan.price}
                </p>
                <button
                  type="submit"
                  disabled={isSubmittingDriver}
                  className="w-full py-3.5 px-5 rounded-full bg-[#023526] hover:bg-[#023526] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
                >
                  {isSubmittingDriver && <Loader2 className="size-4 animate-spin" />}
                  <span>Apply for Driver Pass</span>
                  <ArrowRight className="size-4" />
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}

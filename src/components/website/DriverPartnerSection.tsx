'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, BadgePercent, Check, Loader2, ShieldCheck, Wallet, X, Zap } from 'lucide-react';

const DRIVER_BENEFITS = [
  {
    icon: BadgePercent,
    title: '0% commission, keep 100% fares',
    text: 'No per-trip cuts or hidden deductions. Every rupee of every fare stays with you.',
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
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [driverLicense, setDriverLicense] = useState('');
  const [driverExperience, setDriverExperience] = useState('');
  const [isSubmittingDriver, setIsSubmittingDriver] = useState(false);
  const [driverError, setDriverError] = useState('');
  const [driverRegistered, setDriverRegistered] = useState(false);

  useEffect(() => {
    if (!isModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isModalOpen]);

  const handleOpenModal = () => {
    setDriverError('');
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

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
    <section id="driver-pass" className="bg-[#f7f4ee] py-12 sm:py-12">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-16">
          <div>
            <p className="eyebrow-label text-[#9c7f56]">Driver Partner Program</p>
            <h2 className="mt-2.5 text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-[-0.025em] text-[#023526] leading-[1.12]">
              Drive with Us &amp; Keep{' '}
              <span className="bg-gradient-to-r from-[#023526] via-[#8c6d43] to-[#c5a880] bg-clip-text text-transparent">
                100% of Your Earnings
              </span>
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
              No per-trip cuts. Accept the rides you want, drive on your schedule, and get paid directly by the customer.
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

            {/* <div className="mt-9 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={handleOpenModal}
                className="py-3.5 px-7 rounded-full bg-[#023526] hover:bg-[#034432] text-white font-semibold text-sm inline-flex items-center justify-center gap-2.5 shadow-elegant transition-all cursor-pointer active:scale-95"
              >
                <span>Apply as Driver Partner</span>
                <ArrowRight className="size-4 text-[#e3cca8]" />
              </button>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
                <ShieldCheck className="size-4 text-[#9c7f56]" />
                48-hour quick verification
              </span>
            </div> */}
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
      </div>

      {/* Driver Application Modal */}
      {isModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
            onClick={handleCloseModal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="driver-onboarding-title"
          >
            <div
              className="relative w-full max-w-lg rounded-3xl border border-[#c5a880]/35 bg-white p-6 sm:p-8 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={handleCloseModal}
                aria-label="Close modal"
                className="absolute top-5 right-5 grid size-9 place-items-center rounded-full border border-stone-200 text-slate-500 hover:bg-stone-100 hover:text-[#023526] transition-colors cursor-pointer"
              >
                <X className="size-4" />
              </button>

              <div>
                <p className="eyebrow-label text-[#9c7f56]">Join DRIVONIX</p>
                <h3
                  id="driver-onboarding-title"
                  className="mt-1.5 text-2xl font-semibold text-[#023526] tracking-tight"
                >
                  Quick driver onboarding
                </h3>
                <p className="mt-1.5 text-sm text-slate-600">
                  Share four quick details. Verification usually takes 48 hours.
                </p>
              </div>

              {driverRegistered ? (
                <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-7 text-center space-y-2.5">
                  <Check className="size-9 text-emerald-700 mx-auto" />
                  <h4 className="text-lg font-semibold text-[#023526]">Application Submitted!</h4>
                  <p className="text-sm text-slate-600">
                    Our driver onboarding team will reach out shortly to complete your verification.
                  </p>
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="mt-3 inline-flex items-center justify-center rounded-full bg-[#023526] px-6 py-2.5 text-xs font-semibold text-white cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <form onSubmit={handleRegisterDriver} className="mt-6 space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-[#023526] block mb-1.5">
                      Full name
                    </label>
                    <input
                      required
                      value={driverName}
                      onChange={(e) => setDriverName(e.target.value)}
                      placeholder="e.g. Rajesh Kumar"
                      className="w-full h-11 rounded-xl border border-stone-200 px-3.5 text-sm focus:outline-none focus:border-[#023526]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#023526] block mb-1.5">
                      Mobile number
                    </label>
                    <input
                      required
                      type="tel"
                      value={driverPhone}
                      onChange={(e) => setDriverPhone(e.target.value)}
                      placeholder="98xxx xxxxx"
                      className="w-full h-11 rounded-xl border border-stone-200 px-3.5 text-sm focus:outline-none focus:border-[#023526]"
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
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
                        Years of experience
                      </label>
                      <input
                        value={driverExperience}
                        onChange={(e) => setDriverExperience(e.target.value)}
                        placeholder="e.g. 6"
                        className="w-full h-11 rounded-xl border border-stone-200 px-3.5 text-sm focus:outline-none focus:border-[#023526]"
                      />
                    </div>
                  </div>

                  {driverError && (
                    <p className="text-xs font-semibold text-rose-600">{driverError}</p>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmittingDriver}
                    className="mt-2 w-full py-3.5 px-6 rounded-full bg-[#023526] hover:bg-[#034432] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
                  >
                    {isSubmittingDriver && <Loader2 className="size-4 animate-spin" />}
                    <span>Submit Application</span>
                    <ArrowRight className="size-4 text-[#e3cca8]" />
                  </button>
                </form>
              )}
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}

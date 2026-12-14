'use client';

import React from 'react';
import {
  FileCheck2,
  Fingerprint,
  GraduationCap,
  IdCard,
  LifeBuoy,
  MapPin,
  ShieldCheck,
} from 'lucide-react';

const SAFETY_STEPS = [
  {
    icon: Fingerprint,
    title: 'Identity & address check',
    text: 'Aadhaar, PAN and current address are matched in person before an application moves forward.',
  },
  {
    icon: ShieldCheck,
    title: 'Police verification',
    text: 'Every driver holds a police clearance certificate, renewed on schedule.',
  },
  {
    icon: IdCard,
    title: 'Commercial DL check',
    text: 'Licence class, validity and endorsements are verified against transport records.',
  },
  {
    icon: FileCheck2,
    title: 'Driving record review',
    text: 'Past employers and references are called; violations and claims are screened.',
  },
  {
    icon: GraduationCap,
    title: 'Road test & etiquette training',
    text: 'Manual, automatic and luxury handling tests, followed by hospitality grooming.',
  },
];

export default function SafetyVerification() {
  return (
    <section id="safety" className="bg-[#faf8f5] py-12 sm:py-12">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <p className="eyebrow-label text-[#9c7f56]">Safety &amp; Police Verification</p>
            <h2 className="mt-2.5 text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-[-0.025em] text-[#023526] leading-[1.12]">
              Trust is vetted,{' '}
              <span className="bg-gradient-to-r from-[#023526] via-[#8c6d43] to-[#c5a880] bg-clip-text text-transparent">
                not assumed.
              </span>
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
              Only drivers who clear every step of our five-stage vetting are handed your keys — and every trip stays watched until you&apos;re home.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <div className="rounded-3xl bg-[#023526] p-7 text-[#f7f4ee]">
                <MapPin className="size-6 text-[#c5a880]" />
                <h3 className="mt-4 text-lg font-semibold">Real-time GPS ride tracking</h3>
                <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#f7f4ee]/70">
                  Share a live trip link with family from pickup to drop.
                </p>
              </div>

              <div className="rounded-3xl border border-[#c5a880] bg-[#e3cca8]/30 p-7">
                <LifeBuoy className="size-6 text-[#023526]" />
                <h3 className="mt-4 text-lg font-semibold text-[#023526]">24/7 SOS support</h3>
                <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-600">
                  One call reaches a live response desk, any hour.
                </p>
                <a
                  href="tel:+918025211234"
                  className="mt-3 inline-block text-sm font-semibold text-[#023526] underline underline-offset-4"
                >
                  +91 80 2521 1234
                </a>
              </div>
            </div>
          </div>

          <ol className="relative space-y-5 pl-14 sm:pl-16">
            <div className="absolute top-2 bottom-2 left-[1.35rem] w-px bg-[#c5a880]/50" aria-hidden />
            {SAFETY_STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <li key={step.title} className="relative">
                  <span className="absolute top-6 -left-14 grid size-11 place-items-center rounded-full border border-[#c5a880] bg-[#023526] text-[#e3cca8] sm:-left-16">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <div className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-7 transition-shadow hover:shadow-elegant">
                    <p className="eyebrow-label text-[#9c7f56]">Step {index + 1}</p>
                    <h3 className="mt-1.5 text-xl font-semibold text-[#023526]">{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.text}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

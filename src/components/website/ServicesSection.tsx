'use client';

import React from 'react';
import { ArrowUpRight, Check, KeyRound, MapPinned, Route } from 'lucide-react';

interface ServicesSectionProps {
  onOpenBooking: (serviceType: string) => void;
}

const SERVICES = [
  {
    id: 'local',
    eyebrow: '01 · City & Daily Rides',
    icon: MapPinned,
    name: 'Hourly City Chauffeur',
    bestFor: 'Office Commutes · Dinners · Airport Runs',
    blurb:
      'A verified personal driver for your own car — whether it is a busy weekday schedule, evening out, or multi-stop city errands.',
    highlights: [
      'Uniformed, police-verified chauffeurs',
      'Trained on manual, automatic & luxury cars',
      'Prompt doorstep arrival across the city',
      'Live GPS tracking & OTP-verified start',
    ],
    cta: 'Request City Driver',
    featured: false,
  },
  {
    id: 'outstation',
    eyebrow: '02 · Intercity & Getaways',
    icon: Route,
    name: 'Outstation Highway Driver',
    bestFor: 'Weekend Escapes · Family Trips · Intercity',
    blurb:
      'Seasoned highway specialists for long-distance travel — sit back and arrive rested in the comfort of your own vehicle.',
    highlights: [
      'Experienced highway & ghat-route drivers',
      'Flexible one-way & multi-day journeys',
      'Live route-sharing link for family safety',
      '24/7 concierge & trip coordination',
    ],
    cta: 'Schedule Highway Trip',
    featured: true,
  },
  {
    id: 'valet',
    eyebrow: '03 · Weddings & Venues',
    icon: KeyRound,
    name: 'Luxury Event Valet',
    bestFor: 'Weddings · Corporate Summits · VIP Galas',
    blurb:
      'Turnkey uniformed valet teams with an on-site supervisor, ensuring effortless guest arrivals from the first car to the last.',
    highlights: [
      'Trained valet attendants in signature attire',
      'Dedicated on-site supervisor & podium',
      'Serialized key-tag security & management',
      'Smooth, fast guest vehicle retrieval',
    ],
    cta: 'Arrange Event Valet',
    featured: false,
  },
];

export default function ServicesSection({ onOpenBooking }: ServicesSectionProps) {
  return (
    <section id="services" className="bg-[#faf8f5] py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow-label text-[#9c7f56]">Signature Services</p>
          <h2 className="mt-2.5 text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-[-0.025em] leading-[1.12] text-[#023526]">
            Chauffeur and valet,{' '}
            <span className="bg-gradient-to-r from-[#023526] via-[#8c6d43] to-[#c5a880] bg-clip-text text-transparent">
              done the five-star way.
            </span>
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-600">
            Three tailored mobility experiences built on punctuality, presentation, and verified safety.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {SERVICES.map((service) => {
            const Icon = service.icon;
            return (
              <article
                key={service.id}
                className={`group relative flex flex-col overflow-hidden rounded-3xl border p-8 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-elegant ${
                  service.featured
                    ? 'border-[#c5a880]/40 bg-[#023526] text-[#f7f4ee]'
                    : 'border-stone-200 bg-white text-slate-900'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span
                    className={`grid size-14 place-items-center rounded-2xl transition-transform duration-300 group-hover:rotate-6 ${
                      service.featured
                        ? 'bg-[#c5a880] text-[#023526]'
                        : 'bg-[#023526] text-[#e3cca8]'
                    }`}
                  >
                    <Icon className="size-6" aria-hidden />
                  </span>
                  <span
                    className={`text-[10.5px] font-semibold uppercase tracking-[0.16em] ${
                      service.featured ? 'text-[#e3cca8]' : 'text-[#9c7f56]'
                    }`}
                  >
                    {service.eyebrow}
                  </span>
                </div>

                <h3
                  className={`mt-6 text-2xl font-semibold tracking-tight leading-snug ${
                    service.featured ? 'text-white' : 'text-[#023526]'
                  }`}
                >
                  {service.name}
                </h3>

                <p
                  className={`mt-3 text-sm leading-relaxed ${
                    service.featured ? 'text-[#f7f4ee]/75' : 'text-slate-600'
                  }`}
                >
                  {service.blurb}
                </p>

                <div
                  className={`mt-6 rounded-2xl border px-4 py-3 text-xs font-medium ${
                    service.featured
                      ? 'border-white/15 bg-white/[0.05] text-[#e3cca8]'
                      : 'border-stone-200/80 bg-[#faf8f5] text-[#023526]'
                  }`}
                >
                  {service.bestFor}
                </div>

                <ul className="mt-6 flex-1 space-y-3 text-sm">
                  {service.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check
                        className={`mt-0.5 size-4 shrink-0 ${
                          service.featured ? 'text-[#c5a880]' : 'text-[#023526]'
                        }`}
                      />
                      <span className={service.featured ? 'text-[#f7f4ee]/85' : 'text-slate-700'}>
                        {item}
                      </span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => onOpenBooking(service.id)}
                  className={`mt-8 w-full py-3.5 px-5 rounded-full font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    service.featured
                      ? 'bg-[#e3cca8] hover:bg-[#c5a880] text-[#023526]'
                      : 'bg-[#023526] hover:bg-[#034432] text-white'
                  }`}
                >
                  <span>{service.cta}</span>
                  <ArrowUpRight className="size-4" />
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

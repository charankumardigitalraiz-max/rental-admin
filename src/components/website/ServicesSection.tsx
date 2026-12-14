'use client';

import React from 'react';
import { ArrowUpRight, Check, KeyRound, MapPinned, Route } from 'lucide-react';

interface ServicesSectionProps {
  onOpenBooking: (serviceType: string) => void;
}

const SERVICES = [
  {
    id: 'local',
    icon: MapPinned,
    name: 'Hourly Local Acting Driver',
    price: '₹400',
    unit: '/ 2 Hours',
    blurb:
      'A verified chauffeur for your own car — dinners, airport runs, late nights and errands across the city.',
    inclusions: [
      'Uniformed, police-verified driver',
      'Doorstep pickup in 15–25 minutes',
      'Manual, automatic & luxury trained',
      'Live GPS trip tracking',
    ],
    cta: 'Book a local driver',
    featured: false,
  },
  {
    id: 'outstation',
    icon: Route,
    name: 'Outstation Highway Driver',
    price: '₹1,000',
    unit: '/ 6 Hours',
    blurb:
      'Seasoned highway drivers for Mysuru, Coorg, Chennai and beyond — arrive rested, in your own car.',
    inclusions: [
      '5+ years highway experience',
      'One-way or round-trip plans',
      'Night driving allowance included in quote',
      'Driver stay & meals handled by us',
    ],
    cta: 'Book an outstation driver',
    featured: true,
  },
  {
    id: 'valet',
    icon: KeyRound,
    name: 'Luxury Event Valet Parking',
    price: '₹150',
    unit: '/ Staff / Hr',
    blurb:
      'Turnkey valet teams for weddings, summits and galas, with a supervisor on site from first car to last.',
    inclusions: [
      'Uniformed valet attendants',
      'On-site supervisor & podium',
      'Numbered key tag management',
      '₹10 Lakh liability coverage',
    ],
    cta: 'Book event valet',
    featured: false,
  },
];

export default function ServicesSection({ onOpenBooking }: ServicesSectionProps) {
  return (
    <section id="services" className="bg-[#faf8f5] py-12 sm:py-12">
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
            Three services, one standard: punctual, immaculately presented and fully verified.
          </p>
        </div>

        <div className="mt-14 grid gap-6 lg:grid-cols-3">
          {SERVICES.map((service) => {
            const Icon = service.icon;
            return (
              <article
                key={service.id}
                className={`group relative flex flex-col overflow-hidden rounded-3xl border p-8 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-elegant ${service.featured
                  ? 'border-[#c5a880]/40 bg-[#023526] text-[#f7f4ee]'
                  : 'border-stone-200 bg-white text-slate-900'
                  }`}
              >
                {service.featured && (
                  <span className="eyebrow-label absolute top-7 right-7 rounded-full bg-[#c5a880] px-3 py-1.5 text-[10px] text-[#023526]">
                    Most booked
                  </span>
                )}
                <span
                  className={`grid size-14 place-items-center rounded-2xl transition-transform duration-300 group-hover:rotate-6 ${service.featured ? 'bg-[#c5a880] text-[#023526]' : 'bg-[#023526] text-[#e3cca8]'
                    }`}
                >
                  <Icon className="size-6" aria-hidden />
                </span>
                <h3
                  className={`mt-6 text-2xl font-semibold tracking-tight leading-snug ${service.featured ? 'text-white' : 'text-[#023526]'
                    }`}
                >
                  {service.name}
                </h3>
                <p
                  className={`mt-3 text-sm leading-relaxed ${service.featured ? 'text-[#f7f4ee]/75' : 'text-slate-600'
                    }`}
                >
                  {service.blurb}
                </p>

                <div className="mt-6 flex items-baseline gap-2">
                  <span
                    className={`text-xs font-semibold ${service.featured ? 'text-[#f7f4ee]/60' : 'text-slate-500'
                      }`}
                  >
                    Starting
                  </span>
                  <span
                    className={`text-4xl font-semibold tabular-nums ${service.featured ? 'text-[#e3cca8]' : 'text-[#023526]'
                      }`}
                  >
                    {service.price}
                  </span>
                  <span
                    className={`text-sm font-semibold ${service.featured ? 'text-[#f7f4ee]/70' : 'text-slate-500'
                      }`}
                  >
                    {service.unit}
                  </span>
                </div>

                <ul className="mt-6 flex-1 space-y-3 text-sm">
                  {service.inclusions.map((inc) => (
                    <li key={inc} className="flex items-start gap-2.5">
                      <Check
                        className={`mt-0.5 size-4 shrink-0 ${service.featured ? 'text-[#c5a880]' : 'text-[#023526]'
                          }`}
                      />
                      <span className={service.featured ? 'text-[#f7f4ee]/85' : 'text-slate-700'}>
                        {inc}
                      </span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => onOpenBooking(service.id)}
                  className={`mt-8 w-full py-3.5 px-5 rounded-full font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer ${service.featured
                    ? 'bg-[#e3cca8] hover:bg-[#c5a880] text-[#023526]'
                    : 'bg-[#023526] hover:bg-[#023526] text-white'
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

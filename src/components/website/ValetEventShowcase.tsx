'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, ClipboardCheck, ShieldCheck, Shirt, Tags } from 'lucide-react';

interface ValetEventShowcaseProps {
  onOpenBooking: (serviceType: string, initialData?: any) => void;
}

const VALET_EVENTS = ['Weddings', 'Corporate Leadership Summits', 'Product Launches', 'VIP Galas'];

const VALET_PILLARS = [
  {
    icon: Shirt,
    title: 'Uniformed Valets',
    text: 'Groomed, trained attendants in bandhgala uniform and gloves.',
  },
  {
    icon: ClipboardCheck,
    title: 'On-Site Supervisor',
    text: 'One accountable lead running arrivals, parking and departures.',
  },
  {
    icon: Tags,
    title: 'Key Tag Management',
    text: 'Numbered tags and a sealed key desk — every key traceable.',
  },
  {
    icon: ShieldCheck,
    title: '₹10 Lakh Liability Coverage',
    text: 'Every guest vehicle is covered while in our care.',
  },
];

const PARTNER_VENUES = ['The Leela Palace', 'Taj West End', 'Embassy GolfLinks', 'UB City'];

function AnimatedCounter({
  value,
  suffix = '',
  decimals = 0,
}: {
  value: number;
  suffix?: string;
  decimals?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !started.current) {
          started.current = true;
          const duration = 1200;
          const start = performance.now();
          const tick = (now: number) => {
            const progress = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - progress, 3);
            setDisplay(value * eased);
            if (progress < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }
      },
      { threshold: 0.3 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [value]);

  return (
    <span ref={ref} className="tabular-nums">
      {display.toFixed(decimals)}
      {suffix}
    </span>
  );
}

export default function ValetEventShowcase({ onOpenBooking }: ValetEventShowcaseProps) {
  return (
    <section id="valet-events" className="relative overflow-hidden bg-[#023526] py-12 text-[#f7f4ee] sm:py-12">
      <div className="absolute -top-40 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-[#c5a880]/10 blur-3xl pointer-events-none" />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div className="relative">
            <div className="absolute -top-4 -left-4 h-full w-full rounded-3xl border border-[#c5a880]/50 pointer-events-none" />
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl">
              <img
                src="/valet-event-showcase.jpg"
                alt="DRIVONIX valet team welcoming guests at a luxury venue"
                className="size-full object-cover object-[center_20%]"
              />
            </div>
            <div className="absolute -right-2 -bottom-6 rounded-2xl bg-white p-5 text-slate-900 shadow-elegant sm:right-6">
              <p className="eyebrow-label text-[#9c7f56]">Turnkey operations</p>
              <p className="mt-1 text-xl font-semibold text-[#023526]">First car to last key</p>
            </div>
          </div>

          <div>
            <p className="eyebrow-label text-[#c5a880]">Luxury Event Valet</p>
            <h2 className="mt-2.5 text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-[-0.025em] leading-[1.12]">
              The first impression your guests{' '}
              <span className="text-gold-sheen">remember.</span>
            </h2>
            <p className="mt-4 text-sm sm:text-base text-[#f7f4ee]/75 leading-relaxed">
              We plan, staff and run the entire arrival experience — so your hosts greet guests, not parking queues.
            </p>

            <div className="mt-6 flex flex-wrap gap-2">
              {VALET_EVENTS.map((evt) => (
                <span
                  key={evt}
                  className="rounded-full border border-[#c5a880]/40 px-4 py-2 text-xs font-semibold tracking-wide text-[#e3cca8]"
                >
                  {evt}
                </span>
              ))}
            </div>

            {/* <div className="mt-8">
              <button
                type="button"
                onClick={() => onOpenBooking('valet')}
                className="group inline-flex items-center gap-2 rounded-full bg-[#e3cca8] hover:bg-[#c5a880] text-[#023526] font-semibold text-sm px-7 py-4 transition-all cursor-pointer shadow-lg"
              >
                <span>Plan valet for my event</span>
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </button>
            </div> */}
          </div>
        </div>

        <div className="mt-20 grid gap-px overflow-hidden rounded-3xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
          {VALET_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="group bg-[#023526] p-7 transition-colors duration-300 hover:bg-[#034432]"
              >
                <Icon className="size-7 text-[#c5a880] transition-transform duration-300 group-hover:-translate-y-1" />
                <h3 className="mt-5 text-lg font-semibold text-white">{pillar.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#f7f4ee]/65">{pillar.text}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-16 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-center">
          <dl className="grid grid-cols-3 gap-4">
            <div>
              <dd className="text-3xl sm:text-5xl font-semibold text-[#e3cca8]">
                <AnimatedCounter value={500} suffix="+" />
              </dd>
              <dt className="eyebrow-label mt-2 text-[10px] text-[#f7f4ee]/60">Events Served</dt>
            </div>
            <div>
              <dd className="text-3xl sm:text-5xl font-semibold text-[#e3cca8]">
                <AnimatedCounter value={50} suffix="k+" />
              </dd>
              <dt className="eyebrow-label mt-2 text-[10px] text-[#f7f4ee]/60">Cars Parked</dt>
            </div>
            <div>
              <dd className="text-3xl sm:text-5xl font-semibold text-[#e3cca8]">
                <AnimatedCounter value={99.8} suffix="%" decimals={1} />
              </dd>
              <dt className="eyebrow-label mt-2 text-[10px] text-[#f7f4ee]/60">Satisfaction</dt>
            </div>
          </dl>

          <div>
            <p className="eyebrow-label text-[#c5a880]">Premier partner venues</p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {PARTNER_VENUES.map((v) => (
                <span
                  key={v}
                  className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-[#f7f4ee]"
                >
                  {v}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

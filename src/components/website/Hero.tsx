'use client';

import React, { useEffect, useState } from 'react';

interface HeroProps {
  onOpenBooking?: (serviceType?: string, initialData?: any) => void;
}

export default function Hero({ onOpenBooking: _onOpenBooking }: HeroProps) {
  const [heroScroll, setHeroScroll] = useState(0);

  useEffect(() => {
    const onScroll = () => setHeroScroll(Math.min(window.scrollY, 900));
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <section
      id="top"
      className="relative isolate flex flex-col overflow-hidden bg-[#023526] text-[#f7f4ee] h-[78svh] min-h-[520px] lg:h-svh lg:min-h-[560px]"
    >
      {/* Split Showcase Photos */}
      <div className="relative flex-1 min-h-0 overflow-hidden">
        <div
          className="absolute inset-0 [clip-path:polygon(0_0,57%_0,43%_100%,0_100%)]"
          style={{ transform: `translate3d(0, ${heroScroll * 0.09}px, 0)` }}
        >
          <img
            src="/hero-acting-driver.jpg"
            alt="Uniformed DRIVONIX acting driver at the wheel of a luxury sedan"
            className="anim-hero-zoom-left absolute inset-y-0 left-0 h-full w-[57%] object-cover object-[28%_top]"
          />
        </div>
        <div
          className="absolute inset-0 [clip-path:polygon(57%_0,100%_0,100%_100%,43%_100%)]"
          style={{ transform: `translate3d(0, ${heroScroll * 0.14}px, 0)` }}
        >
          <img
            src="/hero-event-valet.jpg"
            alt="DRIVONIX event valet attendant welcoming guests at a luxury hotel"
            className="anim-hero-zoom-right absolute inset-y-0 right-0 h-full w-[57%] object-cover object-[42%_top]"
          />
        </div>

        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#023526]/55 to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#023526]/65 via-[#023526]/20 to-transparent pointer-events-none" />

        {/* Champagne Diagonal */}
        <svg
          className="absolute inset-0 size-full pointer-events-none"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden
        >
          <line
            x1="57"
            y1="0"
            x2="43"
            y2="100"
            stroke="#e3cca8"
            strokeOpacity="0.35"
            strokeWidth="9"
            vectorEffect="non-scaling-stroke"
            className="anim-line-draw"
          />
          <line
            x1="57"
            y1="0"
            x2="43"
            y2="100"
            stroke="#c5a880"
            strokeWidth="2.5"
            vectorEffect="non-scaling-stroke"
            className="anim-line-draw"
          />
        </svg>

        {/* Vertical Monogram Aligned Along the Diagonal Seam */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[3] pointer-events-none">
          <div className="anim-monogram">
            <span className="block rotate-[18deg] [writing-mode:vertical-rl] text-xl sm:text-2xl lg:text-3xl font-semibold tracking-[0.42em] text-[#e3cca8] [filter:drop-shadow(0_2px_6px_rgba(0,0,0,0.95))_drop-shadow(0_4px_14px_rgba(2,53,38,0.95))] select-none">
              DRIVONIX
            </span>
          </div>
        </div>

        {/* Event Valet Pill */}
        {/* <div className="anim-valet-pill absolute right-4 bottom-5 flex items-center gap-2 rounded-full border border-[#c5a880]/50 bg-[#023526]/80 px-3.5 py-2 text-xs font-semibold tracking-wide text-[#f7f4ee] backdrop-blur-md sm:right-8 lg:top-[44%] lg:bottom-auto">
          <KeyRound className="size-3.5 text-[#c5a880]" aria-hidden /> Event Valet
        </div> */}
        {/* Copy Inside Image Bottom */}
        <div className="relative z-10 flex h-full flex-col justify-end px-5 pt-24 pb-6 sm:px-8 lg:pb-8">
          <div className="mx-auto w-full max-w-7xl">
            <div className="lg:grid lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:items-end lg:gap-10">
              <div />
              <p className="anim-fade-up-sub mt-5 max-w-md text-base leading-relaxed text-[#f7f4ee]/85 sm:text-lg lg:mt-0 lg:ml-auto lg:max-w-xs lg:pb-1 lg:text-right lg:text-base lg:[text-shadow:0_1px_14px_#023526]">
                Premier on-demand acting drivers for your own car, and white-glove valet teams for
                every occasion.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

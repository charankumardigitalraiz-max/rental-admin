'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Quote,
  Star,
} from 'lucide-react';

interface ReviewItem {
  name: string;
  area: string;
  tag: 'Local Acting Driver' | 'Outstation Driver' | 'Event Valet';
  rating: number;
  text: string;
  tripNote: string;
}

const REVIEWS: ReviewItem[] = [
  {
    name: 'Ananya R.',
    area: 'Indiranagar',
    tag: 'Local Acting Driver',
    rating: 5,
    tripNote: 'Late-night city pickup · 20 min arrival',
    text: "Booked at 11 PM after a dinner. The driver arrived in 20 minutes, in uniform, and drove my automatic with real care. I've stopped worrying about the ride home.",
  },
  {
    name: 'Vikram S.',
    area: 'Whitefield',
    tag: 'Outstation Driver',
    rating: 5,
    tripNote: '2-day family highway trip',
    text: 'Smooth, unhurried highway driving to Coorg and back with my parents. Our chauffeur knew every safe rest stop and handled night traffic effortlessly.',
  },
  {
    name: 'Meera & Karthik',
    area: 'Palace Grounds',
    tag: 'Event Valet',
    rating: 5,
    tripNote: '400+ guest wedding reception',
    text: 'Four hundred guests at our wedding and not one queue at the gate. The supervisor ran the driveway like a five-star hotel.',
  },
  {
    name: 'Rohit M.',
    area: 'Koramangala',
    tag: 'Local Acting Driver',
    rating: 5,
    tripNote: '4-hour city errands',
    text: 'Clear pricing up front and the final bill matched the estimate exactly. Driver was polite and knew every shortcut without needing directions.',
  },
  {
    name: 'Priya N.',
    area: 'UB City',
    tag: 'Event Valet',
    rating: 5,
    tripNote: 'Corporate product launch',
    text: 'We used DRIVONIX for a product launch. Uniformed team, numbered tags, cars returned in under four minutes. Our leadership noticed.',
  },
  {
    name: 'Arjun D.',
    area: 'Hebbal',
    tag: 'Outstation Driver',
    rating: 5,
    tripNote: 'Early morning intercity drop',
    text: 'Early morning one-way highway drop. Live tracking link shared with my family all the way. Professional from start to finish.',
  },
];

const FILTERS: Array<'All' | ReviewItem['tag']> = [
  'All',
  'Local Acting Driver',
  'Outstation Driver',
  'Event Valet',
];

export default function TestimonialsSection() {
  const [activeFilter, setActiveFilter] = useState<'All' | ReviewItem['tag']>('All');
  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const [carouselIdx, setCarouselIdx] = useState(0);
  const [isCarouselPaused, setIsCarouselPaused] = useState(false);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const offsetRef = useRef<number>(0);
  const targetOffsetRef = useRef<number | null>(null);

  const filteredReviews = useMemo(() => {
    if (activeFilter === 'All') return REVIEWS;
    return REVIEWS.filter((r) => r.tag === activeFilter);
  }, [activeFilter]);

  const safeIdx = spotlightIdx % filteredReviews.length;
  const featured = filteredReviews[safeIdx] || REVIEWS[0];
  const secondaryReviews = filteredReviews.filter((_, i) => i !== safeIdx);

  const handleFilterChange = (filter: 'All' | ReviewItem['tag']) => {
    setActiveFilter(filter);
    setSpotlightIdx(0);
    setCarouselIdx(0);
  };

  const loopReviews = useMemo(() => {
    if (secondaryReviews.length <= 1) return secondaryReviews;
    return [...secondaryReviews, ...secondaryReviews];
  }, [secondaryReviews]);

  const getStepWidth = () => {
    const track = trackRef.current;
    if (!track || track.children.length < 2) return 0;
    const first = track.children[0] as HTMLElement;
    const second = track.children[1] as HTMLElement;
    return second.offsetLeft - first.offsetLeft;
  };

  const scrollToCard = (index: number) => {
    if (secondaryReviews.length === 0) return;
    const bounded = (index + secondaryReviews.length) % secondaryReviews.length;
    const step = getStepWidth();
    if (step > 0) {
      targetOffsetRef.current = bounded * step;
    }
    setCarouselIdx(bounded);
  };

  useEffect(() => {
    offsetRef.current = 0;
    targetOffsetRef.current = null;
    if (trackRef.current) {
      trackRef.current.style.transform = 'translate3d(0px, 0, 0)';
    }
  }, [activeFilter, spotlightIdx]);

  useEffect(() => {
    if (secondaryReviews.length <= 1) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(48, now - lastTime) / 1000;
      lastTime = now;

      const track = trackRef.current;
      if (track) {
        const halfWidth = track.scrollWidth / 2;
        if (halfWidth > 0) {
          if (targetOffsetRef.current !== null) {
            const diff = targetOffsetRef.current - offsetRef.current;
            if (Math.abs(diff) < 0.5) {
              offsetRef.current = targetOffsetRef.current;
              targetOffsetRef.current = null;
            } else {
              offsetRef.current += diff * Math.min(1, dt * 8.5);
            }
          } else if (!isCarouselPaused) {
            offsetRef.current += dt * 38;
          }

          if (offsetRef.current >= halfWidth) {
            offsetRef.current -= halfWidth;
            if (targetOffsetRef.current !== null) {
              targetOffsetRef.current -= halfWidth;
            }
          } else if (offsetRef.current < 0) {
            offsetRef.current += halfWidth;
            if (targetOffsetRef.current !== null) {
              targetOffsetRef.current += halfWidth;
            }
          }

          track.style.transform = `translate3d(${-offsetRef.current.toFixed(2)}px, 0, 0)`;

          const step = getStepWidth();
          if (step > 0) {
            const active = Math.round(offsetRef.current / step) % secondaryReviews.length;
            setCarouselIdx((prev) => (prev === active ? prev : active));
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isCarouselPaused, secondaryReviews.length]);

  return (
    <section id="reviews" className="bg-[#f7f4ee] py-12 sm:py-12">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        {/* Header + Category Filter Pills */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="eyebrow-label text-[#9c7f56]">Client Testimonials</p>
            <h2 className="mt-2.5 text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-[-0.025em] leading-[1.12] text-[#023526]">
              Rated 4.9★ by the people{' '}
              <span className="bg-gradient-to-r from-[#023526] via-[#8c6d43] to-[#c5a880] bg-clip-text text-transparent">
                we drive home.
              </span>
            </h2>
          </div>
        </div>

        {/* Spotlight Featured Review */}
        <div className="mt-10 rounded-3xl bg-[#023526] p-6 sm:p-9 text-[#f7f4ee] border border-[#c5a880]/30 shadow-elegant relative overflow-hidden">
          <div className="absolute -top-24 -right-24 size-64 rounded-full bg-[#c5a880]/15 blur-3xl pointer-events-none" />
          <div className="relative z-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex gap-1" aria-label={`${featured.rating} out of 5 stars`}>
                  {Array.from({ length: 5 }, (_, s) => (
                    <Star
                      key={s}
                      className={
                        s < featured.rating
                          ? 'size-4 fill-[#c5a880] text-[#c5a880]'
                          : 'size-4 text-white/20'
                      }
                    />
                  ))}
                </div>
                <span className="rounded-full border border-[#c5a880]/40 bg-white/5 px-3 py-1 text-[11px] font-semibold text-[#e3cca8]">
                  {featured.tag}
                </span>
                <span className="text-xs text-[#f7f4ee]/65">{featured.tripNote}</span>
              </div>

              <blockquote className="mt-5 text-lg sm:text-2xl font-medium leading-relaxed text-white max-w-4xl">
                “{featured.text}”
              </blockquote>

              <div className="mt-6 flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-full bg-[#c5a880] text-[#023526] font-semibold text-sm shrink-0">
                  {featured.name.charAt(0)}
                </span>
                <div>
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-white">
                    {featured.name}
                    <BadgeCheck className="size-4 text-[#c5a880]" />
                  </span>
                  <span className="text-xs text-[#f7f4ee]/65">{featured.area}</span>
                </div>
              </div>
            </div>

            {filteredReviews.length > 1 && (
              <div className="flex items-center gap-2 lg:flex-col lg:items-end justify-between">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setSpotlightIdx((prev) => (prev - 1 + filteredReviews.length) % filteredReviews.length)
                    }
                    aria-label="Previous review"
                    className="grid size-10 place-items-center rounded-full border border-[#c5a880]/40 text-[#e3cca8] hover:bg-[#c5a880] hover:text-[#023526] transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSpotlightIdx((prev) => (prev + 1) % filteredReviews.length)}
                    aria-label="Next review"
                    className="grid size-10 place-items-center rounded-full border border-[#c5a880]/40 text-[#e3cca8] hover:bg-[#c5a880] hover:text-[#023526] transition-colors cursor-pointer"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </div>
                <span className="text-[11px] text-[#f7f4ee]/60 tabular-nums lg:mt-2">
                  0{safeIdx + 1} / 0{filteredReviews.length}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Supporting Reviews Carousel */}
        <div
          className="mt-8"
          onMouseEnter={() => setIsCarouselPaused(true)}
          onMouseLeave={() => setIsCarouselPaused(false)}
          onFocusCapture={() => setIsCarouselPaused(true)}
          onBlurCapture={() => setIsCarouselPaused(false)}
        >
          <div className="mb-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#c5a880]" />
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#023526]/75">
                More Verified Stories
              </span>
            </div>

            {secondaryReviews.length > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollToCard(carouselIdx - 1)}
                  aria-label="Previous testimonials"
                  className="grid size-9 place-items-center rounded-full border border-stone-300 bg-white text-[#023526] transition-colors hover:border-[#023526] hover:bg-[#023526] hover:text-[#e3cca8] cursor-pointer"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToCard(carouselIdx + 1)}
                  aria-label="Next testimonials"
                  className="grid size-9 place-items-center rounded-full border border-stone-300 bg-white text-[#023526] transition-colors hover:border-[#023526] hover:bg-[#023526] hover:text-[#e3cca8] cursor-pointer"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
            )}
          </div>

          <div ref={viewportRef} className="relative overflow-hidden py-3 -my-3">
            {/* Soft Edge Gradient Masks */}
            <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 sm:w-12 bg-gradient-to-r from-[#f7f4ee] to-transparent" />
            <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 sm:w-12 bg-gradient-to-l from-[#f7f4ee] to-transparent" />

            <div
              ref={trackRef}
              className="flex gap-5 will-change-transform"
            >
              {loopReviews.map((review, idx) => (
                <figure
                  key={`${review.name}-${idx}`}
                  className="relative flex w-[82vw] sm:w-[340px] md:w-[360px] lg:w-[390px] shrink-0 flex-col rounded-3xl border border-stone-200/90 bg-white p-7 transition-all duration-300 hover:-translate-y-1.5 hover:border-[#c5a880]/70 hover:shadow-[0_18px_38px_-14px_rgba(2,53,38,0.16)]"
                >
                  <Quote className="absolute top-6 right-6 size-7 text-[#e3cca8]" aria-hidden />
                  <div className="flex gap-1">
                    {Array.from({ length: 5 }, (_, s) => (
                      <Star
                        key={s}
                        className={
                          s < review.rating
                            ? 'size-3.5 fill-[#c5a880] text-[#c5a880]'
                            : 'size-3.5 text-stone-200'
                        }
                      />
                    ))}
                  </div>
                  <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-slate-700">
                    “{review.text}”
                  </blockquote>
                  <figcaption className="mt-5 flex items-center justify-between gap-3 border-t border-stone-100 pt-4">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="grid size-8 place-items-center rounded-full bg-[#023526] text-[#e3cca8] text-xs font-semibold shrink-0">
                        {review.name.charAt(0)}
                      </span>
                      <div className="min-w-0">
                        <span className="flex items-center gap-1 font-semibold text-[#023526] text-xs truncate">
                          {review.name} <BadgeCheck className="size-3.5 shrink-0 text-[#9c7f56]" />
                        </span>
                        <span className="block text-[11px] text-slate-500 truncate">{review.area}</span>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#faf8f5] border border-stone-200 px-2.5 py-1 text-[10.5px] font-semibold text-[#023526]">
                      {review.tag}
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>

          {secondaryReviews.length > 1 && (
            <div className="mt-4 flex items-center justify-center gap-2">
              {secondaryReviews.map((review, idx) => {
                const active = idx === carouselIdx;
                return (
                  <button
                    key={review.name}
                    type="button"
                    onClick={() => scrollToCard(idx)}
                    aria-label={`View testimonial ${idx + 1}`}
                    className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${active ? 'w-7 bg-[#023526]' : 'w-2 bg-stone-300 hover:bg-[#c5a880]'
                      }`}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

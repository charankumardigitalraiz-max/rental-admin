'use client';

import React from 'react';
import { BadgeCheck, Quote, Star } from 'lucide-react';

const REVIEWS = [
  {
    name: 'Ananya R.',
    area: 'Indiranagar',
    tag: 'Local Acting Driver',
    rating: 5,
    text: "Booked at 11 PM after a dinner. The driver arrived in 20 minutes, in uniform, and drove my automatic with real care. I've stopped worrying about the ride home.",
  },
  {
    name: 'Vikram S.',
    area: 'Whitefield',
    tag: 'Outstation Driver',
    rating: 5,
    text: 'Bangalore to Coorg and back with my parents. Smooth, unhurried highway driving and a driver who knew every good stop. Worth every rupee.',
  },
  {
    name: 'Meera & Karthik',
    area: 'Palace Grounds',
    tag: 'Event Valet',
    rating: 5,
    text: 'Four hundred guests at our wedding and not one queue at the gate. The supervisor ran the driveway like a five-star hotel.',
  },
  {
    name: 'Rohit M.',
    area: 'Koramangala',
    tag: 'Local Acting Driver',
    rating: 4,
    text: 'Clear pricing up front and the final bill matched the estimate exactly. Driver was polite and knew the lanes better than my maps app.',
  },
  {
    name: 'Priya N.',
    area: 'UB City',
    tag: 'Event Valet',
    rating: 5,
    text: 'We used DRIVONIX for a product launch. Uniformed team, numbered tags, cars returned in under four minutes. Our leadership noticed.',
  },
  {
    name: 'Arjun D.',
    area: 'Hebbal',
    tag: 'Outstation Driver',
    rating: 5,
    text: 'Early morning one-way drop to Chennai. Tracking link shared with my wife all the way. Professional from start to finish.',
  },
];

export default function TestimonialsSection() {
  return (
    <section id="reviews" className="bg-[#f7f4ee] py-12 sm:py-12">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow-label text-[#9c7f56]">Client Testimonials</p>
          <h2 className="mt-2.5 text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-[-0.025em] leading-[1.12] text-[#023526]">
            Rated 4.9★ by the people{' '}
            <span className="bg-gradient-to-r from-[#023526] via-[#8c6d43] to-[#c5a880] bg-clip-text text-transparent">
              we drive home.
            </span>
          </h2>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {REVIEWS.map((review) => (
            <figure
              key={review.name}
              className="relative flex flex-col rounded-3xl border border-stone-200 bg-white p-8 transition-all duration-300 hover:-translate-y-1 hover:shadow-elegant"
            >
              <Quote className="absolute top-7 right-7 size-8 text-[#e3cca8]" aria-hidden />
              <div className="flex gap-1">
                {Array.from({ length: 5 }, (_, s) => (
                  <Star
                    key={s}
                    className={
                      s < review.rating
                        ? 'size-4 fill-[#c5a880] text-[#c5a880]'
                        : 'size-4 text-stone-200'
                    }
                  />
                ))}
              </div>
              <blockquote className="mt-5 flex-1 text-sm leading-relaxed text-slate-800">
                “{review.text}”
              </blockquote>
              <figcaption className="mt-6 flex items-end justify-between gap-4 border-t border-stone-100 pt-5">
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 font-semibold text-[#023526] text-sm">
                    {review.name} <BadgeCheck className="size-4 shrink-0 text-[#9c7f56]" />
                  </span>
                  <span className="block text-xs text-slate-500">{review.area}, Bangalore</span>
                </span>
                <span className="shrink-0 rounded-full bg-[#023526] px-3 py-1.5 text-[11px] font-semibold text-[#e3cca8]">
                  {review.tag}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

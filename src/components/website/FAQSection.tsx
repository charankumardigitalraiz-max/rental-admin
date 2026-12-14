'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronDown, Clock, Headphones, Phone, ShieldCheck } from 'lucide-react';

const FAQS = [
  {
    q: 'How quickly can a driver reach me?',
    a: 'Across most of Bangalore a verified driver is dispatched within 15–25 minutes of confirmation. You can also schedule a driver in advance for a set date and time.',
  },
  {
    q: 'How do I book, and can I book for someone else?',
    a: 'Use any Book button on this page or call the 24/7 helpline. You can book for family or guests — just give us their name and number as the trip contact.',
  },
  {
    q: 'How is the fare calculated?',
    a: 'Local and outstation fares are calculated dynamically from verified admin tariffs with extra hours, night shift and outstation allowances itemised separately. Event valet is billed per staff per hour, with 18% GST added to every fare.',
  },
  {
    q: "What do I pay for besides the driver's fare?",
    a: 'Fuel, tolls and parking are paid by you, as the trip is in your own car. There are no surge fees and no hidden platform charges.',
  },
  {
    q: 'Are your drivers verified?',
    a: 'Yes. Every driver clears identity checks, police verification, a commercial driving licence check, a driving record review and a road test before their first trip.',
  },
  {
    q: 'What happens if something goes wrong during a trip?',
    a: 'Every trip is GPS tracked and you can reach our SOS desk on the helpline at any hour. A duty manager stays on the line until the situation is resolved.',
  },
  {
    q: 'How many valets does my event need?',
    a: "As a guide, plan one valet for every 12–15 guest cars, plus an on-site supervisor. Share your guest count and venue layout and we'll recommend the team size.",
  },
  {
    q: 'Are guest cars insured while with your valets?',
    a: "Yes. Vehicles in our valets' care are covered by ₹10 Lakh liability coverage, and every key is logged with a numbered tag from handover to return.",
  },
];

export default function FAQSection() {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  return (
    <section id="faqs" className="bg-[#faf8f5] py-12 sm:py-12">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start space-y-6">
          <div>
            <p className="eyebrow-label text-[#9c7f56]">FAQs</p>
            <h2 className="mt-2.5 text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-[-0.025em] text-[#023526] leading-[1.12]">
              Everything you&apos;d ask{' '}
              <span className="bg-gradient-to-r from-[#023526] via-[#8c6d43] to-[#c5a880] bg-clip-text text-transparent">
                our concierge.
              </span>
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
              Booking, pricing, safety and valet logistics — answered plainly.
            </p>
          </div>

          {/* Concierge Direct Support Card */}
          <div className="rounded-3xl bg-[#023526] p-6 text-[#f7f4ee] border border-[#c5a880]/25 shadow-elegant space-y-4">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-[#023526] border border-[#c5a880]/40 text-[#e3cca8]">
                <Headphones className="size-5" aria-hidden />
              </span>
              <div>
                <p className="text-sm font-semibold text-white">Still have a question?</p>
                <p className="text-xs text-[#f7f4ee]/70">Speak directly with our 24/7 dispatch desk</p>
              </div>
            </div>

            <div className="space-y-2.5 border-t border-white/10 pt-4 text-xs text-[#f7f4ee]/80">
              <div className="flex items-center gap-2.5">
                <Clock className="size-4 text-[#c5a880] shrink-0" />
                <span>Average driver match in 15–25 minutes</span>
              </div>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="size-4 text-[#c5a880] shrink-0" />
                <span>Verified commercial chauffeurs &amp; ₹10L valet cover</span>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <a
                href="tel:+918025211234"
                className="inline-flex items-center gap-2 rounded-full bg-[#e3cca8] hover:bg-[#c5a880] text-[#023526] font-semibold text-xs px-4 py-2.5 transition-all"
              >
                <Phone className="size-3.5" />
                <span className="tabular-nums">+91 80 2521 1234</span>
              </a>
              <Link
                href="/contact-us"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#e3cca8] hover:text-white transition-colors"
              >
                <span>Contact Support</span>
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-stone-200 bg-white px-6 sm:px-9 divide-y divide-stone-200">
          {FAQS.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div key={faq.q} className="py-5">
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 text-left font-semibold text-base sm:text-lg text-[#023526] hover:text-[#9c7f56] transition-colors cursor-pointer"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`size-5 shrink-0 text-[#9c7f56] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''
                      }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-3 text-sm leading-relaxed text-slate-600 pr-6">{faq.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

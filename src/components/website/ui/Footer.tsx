'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Clock, MapPin, Phone } from 'lucide-react';

interface FooterProps {
  onOpenBooking?: (serviceType: string) => void;
}

const NAV_LINKS = [
  { href: '#services', label: 'Services' },
  { href: '#fare-estimator', label: 'Fare Estimator' },
  { href: '#valet-events', label: 'Valet Events' },
  { href: '#driver-pass', label: 'Driver Pass' },
  { href: '#safety', label: 'Safety' },
  { href: '#faqs', label: 'FAQs' },
];

export default function Footer({ onOpenBooking }: FooterProps) {
  return (
    <footer className="bg-[#023526] text-[#f7f4ee]">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        {/* Compact CTA Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 py-8">
          <div>
            <p className="eyebrow-label text-[#c5a880]">Ready when you are</p>
            <h2 className="mt-1.5 text-xl sm:text-2xl font-semibold tracking-[-0.02em] leading-snug">
              Hand over the keys.{' '}
              <span className="text-gold-sheen">We&apos;ll take it from here.</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onOpenBooking ? (
              <>
                <button
                  type="button"
                  onClick={() => onOpenBooking('local')}
                  className="group inline-flex items-center gap-2 rounded-full bg-[#e3cca8] hover:bg-[#c5a880] text-[#023526] font-semibold text-xs px-5 py-2.5 transition-all cursor-pointer"
                >
                  <span>Book Driver Now</span>
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenBooking('valet')}
                  className="inline-flex items-center gap-2 rounded-full border border-[#c5a880]/50 hover:bg-white/10 text-[#f7f4ee] font-semibold text-xs px-5 py-2.5 transition-all cursor-pointer"
                >
                  Book Event Valet
                </button>
              </>
            ) : (
              <Link
                href="/#fare-estimator"
                className="group inline-flex items-center gap-2 rounded-full bg-[#e3cca8] hover:bg-[#c5a880] text-[#023526] font-semibold text-xs px-5 py-2.5 transition-all"
              >
                <span>Book Driver Now</span>
                <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
            )}
          </div>
        </div>

        {/* Compact 3-Column Main Grid */}
        <div className="grid gap-8 py-8 sm:grid-cols-2 lg:grid-cols-12 items-start">
          {/* Brand */}
          <div className="lg:col-span-5">
            <a href="#top" className="inline-flex items-center gap-3">
              <img
                src="/logo.png"
                alt="DRIVONIX"
                width={38}
                height={38}
                className="size-9 shrink-0 rounded-full ring-1 ring-[#c5a880]/60 object-contain bg-white/10"
              />
              <span className="leading-none">
                <span className="block text-sm font-semibold tracking-[0.22em] text-[#f7f4ee]">
                  DRIVONIX
                </span>
                <span className="mt-1 block text-[9.5px] font-semibold tracking-[0.2em] text-[#c5a880] uppercase">
                  Driver &amp; Valet
                </span>
              </span>
            </a>
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-[#f7f4ee]/65">
              Premier on-demand acting drivers and luxury event valet teams, available 24/7.
            </p>
          </div>

          {/* Quick Links (2-Column Compact List) */}
          <nav aria-label="Footer" className="lg:col-span-4">
            <p className="eyebrow-label text-[#c5a880]">Quick links</p>
            <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-xs">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a href={link.href} className="text-[#f7f4ee]/75 transition-colors hover:text-[#e3cca8]">
                    {link.label}
                  </a>
                </li>
              ))}
              <li>
                <Link href="/contact-us" className="text-[#f7f4ee]/75 transition-colors hover:text-[#e3cca8]">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link href="/privacy-policy" className="text-[#f7f4ee]/75 transition-colors hover:text-[#e3cca8]">
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </nav>

          {/* 24/7 Contact */}
          <div className="lg:col-span-3">
            <p className="eyebrow-label text-[#c5a880]">24/7 contact</p>
            <ul className="mt-3 space-y-2 text-xs text-[#f7f4ee]/75">
              <li>
                <a
                  href="tel:+918025211234"
                  className="inline-flex items-center gap-2 font-semibold text-[#f7f4ee] transition-colors hover:text-[#e3cca8]"
                >
                  <Phone className="size-3.5 shrink-0 text-[#c5a880]" />
                  <span className="tabular-nums">+91 80 2521 1234</span>
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Clock className="size-3.5 shrink-0 text-[#c5a880]" />
                <span>Open 24 hours, every day</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="size-3.5 shrink-0 text-[#c5a880]" />
                <span>Bengaluru, Karnataka</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="gold-rule" aria-hidden />
        <div className="flex flex-wrap justify-between gap-2 py-4 text-[11px] text-[#f7f4ee]/50">
          <p>© 2026 DRIVONIX Driver &amp; Valet Services. All rights reserved.</p>
          <p>Police-verified chauffeurs · 18% GST included in quoted totals</p>
        </div>
      </div>
    </footer>
  );
}

'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Calculator,
  Car,
  Clock,
  Download,
  FileText,
  HelpCircle,
  KeyRound,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Smartphone,
  UserCheck,
} from 'lucide-react';

interface FooterProps {
  onOpenBooking?: (serviceType: string) => void;
}

const NAV_LINKS = [
  { href: '#services', label: 'Services', icon: Car },
  { href: '#fare-estimator', label: 'Fare Estimator', icon: Calculator },
  { href: '#valet-events', label: 'Valet Events', icon: KeyRound },
  { href: '#driver-pass', label: 'Driver Partner', icon: UserCheck },
  { href: '#safety', label: 'Safety', icon: ShieldCheck },
  { href: '#download-app', label: 'Download App', icon: Smartphone },
  { href: '#faqs', label: 'FAQs', icon: HelpCircle },
];

export default function Footer({ onOpenBooking: _onOpenBooking }: FooterProps) {
  const pathname = usePathname();
  const isHomePage = pathname === '/';
  const resolveHref = (hash: string) => (isHomePage ? hash : `/${hash}`);

  return (
    <footer className="relative overflow-hidden bg-gradient-to-b from-[#023526] via-[#022a1e] to-[#011a12] text-[#f7f4ee]">
      {/* Architectural Background Effects */}
      <div className="h-px w-full bg-gradient-to-r from-transparent via-[#c5a880]/70 to-transparent" aria-hidden />
      <div
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          backgroundImage: 'radial-gradient(rgba(227, 204, 168, 0.14) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          maskImage: 'radial-gradient(ellipse 80% 70% at 50% 35%, black 20%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 80% 70% at 50% 35%, black 20%, transparent 100%)',
        }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -top-28 right-8 size-80 rounded-full bg-[#c5a880]/15 blur-3xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -bottom-32 -left-16 size-80 rounded-full bg-[#0a5c43]/30 blur-3xl"
        aria-hidden
      />
      {/* Subtle Concentric Orbital Rings */}
      <div
        className="pointer-events-none absolute -bottom-36 -right-24 size-[420px] rounded-full border border-[#c5a880]/10"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -bottom-24 -right-12 size-[300px] rounded-full border border-[#c5a880]/10"
        aria-hidden
      />
      {/* Subtle Brand Watermark */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center overflow-hidden select-none"
        aria-hidden
      >
        <span className="text-[76px] sm:text-[120px] lg:text-[165px] font-bold tracking-[0.22em] leading-none text-[#e3cca8]/[0.03] whitespace-nowrap">
          DRIVONIX
        </span>
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8">
        {/* Compact CTA Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 py-8">
          <div>
            <p className="eyebrow-label text-[#c5a880]">Ready when you are</p>
            <h2 className="mt-1.5 text-xl sm:text-2xl font-semibold tracking-[-0.02em] leading-snug">
              Hand over the keys.{' '}
              <span className="bg-gradient-to-r from-[#f7f4ee] via-[#e3cca8] to-[#c5a880] bg-clip-text text-transparent">
                We&apos;ll take it from here.
              </span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href={resolveHref('#download-app')}
              className="group inline-flex items-center gap-2 rounded-full bg-[#e3cca8] hover:bg-[#c5a880] text-[#023526] font-semibold text-xs px-5 py-2.5 shadow-sm transition-all cursor-pointer active:scale-95"
            >
              <Download className="size-3.5" aria-hidden />
              <span>Download App</span>
            </a>
            <Link
              href="/contact-us"
              className="inline-flex items-center gap-2 rounded-full border border-[#c5a880]/50 hover:bg-white/10 text-[#f7f4ee] font-semibold text-xs px-5 py-2.5 transition-all active:scale-95"
            >
              <Mail className="size-3.5 text-[#c5a880]" aria-hidden />
              <span>Contact Us</span>
            </Link>
          </div>
        </div>

        {/* Compact 3-Column Main Grid */}
        <div className="grid gap-8 py-8 sm:grid-cols-2 lg:grid-cols-12 items-start">
          {/* Brand */}
          <div className="lg:col-span-4">
            <a href={isHomePage ? '#top' : '/'} className="inline-flex items-center gap-3">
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
              </span>
            </a>
            <p className="mt-3 max-w-sm text-xs leading-6 text-[#f7f4ee]/85">
              Premier on-demand acting drivers, outstation highway chauffeurs, and luxury event valet teams. Police-verified professionals, OTP-secured rides, and instant dispatch available 24/7.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#c5a880]/30 bg-white/[0.04] px-3 py-1 text-[10.5px] font-medium text-[#e3cca8]">
              <ShieldCheck className="size-3.5 text-[#c5a880]" />
              <span>Police-Verified Chauffeurs</span>
            </div>
          </div>

          {/* Quick Links (2-Column Compact List with Icons) */}
          <nav aria-label="Footer" className="lg:col-span-5">
            <p className="eyebrow-label text-[#e3cca8]">Quick links</p>
            <ul className="mt-3.5 grid grid-cols-2 gap-x-5 gap-y-2.5 text-xs">
              {NAV_LINKS.map((link) => {
                const Icon = link.icon;
                return (
                  <li key={link.href}>
                    <a
                      href={resolveHref(link.href)}
                      className="group inline-flex items-center gap-2 text-[#f7f4ee] transition-colors hover:text-[#e3cca8]"
                    >
                      <Icon className="size-3.5 shrink-0 text-[#e3cca8] transition-transform duration-200 group-hover:scale-110" />
                      <span>{link.label}</span>
                    </a>
                  </li>
                );
              })}
              <li>
                <Link
                  href="/contact-us"
                  className="group inline-flex items-center gap-2 text-[#f7f4ee] transition-colors hover:text-[#e3cca8]"
                >
                  <Mail className="size-3.5 shrink-0 text-[#e3cca8] transition-transform duration-200 group-hover:scale-110" />
                  <span>Contact Us</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy-policy"
                  className="group inline-flex items-center gap-2 text-[#f7f4ee] transition-colors hover:text-[#e3cca8]"
                >
                  <FileText className="size-3.5 shrink-0 text-[#e3cca8] transition-transform duration-200 group-hover:scale-110" />
                  <span>Privacy Policy</span>
                </Link>
              </li>
            </ul>
          </nav>

          {/* 24/7 Contact */}
          <div className="lg:col-span-3">
            <p className="eyebrow-label text-[#c5a880]">24/7 contact</p>
            <ul className="mt-3.5 space-y-2.5 text-xs text-[#f7f4ee]/75">
              <li>
                <a
                  href="tel:+917799667934"
                  className="inline-flex items-center gap-2.5 font-semibold text-[#f7f4ee] transition-colors hover:text-[#e3cca8]"
                >
                  <span className="grid size-6 place-items-center rounded-full border border-[#c5a880]/40 bg-white/[0.04]">
                    <Phone className="size-3 text-[#c5a880]" />
                  </span>
                  <span className="tabular-nums">+91 77996 67934</span>
                </a>
              </li>
              <li>
                <a
                  href="mailto:drivonix2@gmail.com"
                  className="inline-flex items-center gap-2.5 font-medium text-[#f7f4ee]/90 transition-colors hover:text-[#e3cca8]"
                >
                  <span className="grid size-6 place-items-center rounded-full border border-[#c5a880]/40 bg-white/[0.04]">
                    <Mail className="size-3 text-[#c5a880]" />
                  </span>
                  <span>drivonix2@gmail.com</span>
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="grid size-6 place-items-center rounded-full border border-[#c5a880]/40 bg-white/[0.04]">
                  <Clock className="size-3 text-[#c5a880]" />
                </span>
                <span>Open 24 hours, every day</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border border-[#c5a880]/40 bg-white/[0.04]">
                  <MapPin className="size-3 text-[#c5a880]" />
                </span>
                <span className="leading-relaxed">
                  11-3-357/16/4/A, Parsigutta, Secunderabad, Hyderabad, Telangana, India
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="h-px w-full bg-gradient-to-r from-transparent via-[#c5a880]/30 to-transparent" aria-hidden />
        <div className="flex flex-wrap items-center justify-between gap-2 py-4 text-[11px] text-[#f7f4ee]/70">
          <p>© 2027 DRIVONIX. All rights reserved.</p>
          <p>
            Designed by{' '}
            <span className="text-[#e3cca8] font-medium">
              Digitalraiz Creative Solutions
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}

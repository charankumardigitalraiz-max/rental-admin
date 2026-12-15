'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Download, Menu, Phone, X } from 'lucide-react';

interface NavbarProps {
  onOpenBooking?: (serviceType?: string) => void;
  alwaysSolid?: boolean;
}

const NAV_LINKS = [
  { href: '#services', label: 'Services' },
  { href: '#fare-estimator', label: 'Fare Estimator' },
  { href: '#valet-events', label: 'Valet Events' },
  { href: '#driver-pass', label: 'Driver Pass' },
  { href: '#safety', label: 'Safety' },
  { href: '#faqs', label: 'FAQs' },
];

export default function Navbar({ onOpenBooking: _onOpenBooking, alwaysSolid }: NavbarProps) {
  const pathname = usePathname();
  const isHomePage = pathname === '/';
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const useSolidNavbar = alwaysSolid || !isHomePage || scrolled;
  const resolveHref = (hash: string) => (isHomePage ? hash : `/${hash}`);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 border-b transition-all duration-300 ${
        useSolidNavbar
          ? 'border-[#c5a880]/20 bg-[#023526]/95 py-2.5 shadow-elegant backdrop-blur-md'
          : 'border-transparent bg-transparent py-4'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-5 sm:px-8">
        <a href={isHomePage ? '#top' : '/'} className="flex min-w-0 items-center gap-3">
          <img
            src="/logo.png"
            alt="DRIVONIX"
            width={44}
            height={44}
            className="size-10 sm:size-11 shrink-0 rounded-full ring-1 ring-[#c5a880]/60 object-contain bg-white/10"
          />
          <span className="min-w-0 leading-none">
            <span className="block text-[15px] font-semibold tracking-[0.22em] text-[#f7f4ee]">
              DRIVONIX
            </span>
            <span className="mt-1.5 block text-[10px] font-semibold tracking-[0.2em] text-[#c5a880] uppercase">
              Driver &amp; Valet
            </span>
          </span>
        </a>

        <nav aria-label="Primary" className="hidden items-center gap-7 xl:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={resolveHref(link.href)}
              className="group relative py-2 text-[13px] font-semibold tracking-wide text-[#f7f4ee]/85 transition-colors hover:text-[#e3cca8]"
            >
              {link.label}
              <span className="absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-[#c5a880] transition-transform duration-300 group-hover:scale-x-100" />
            </a>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-3 sm:gap-5">
          <a
            href="tel:+917799667934"
            className="hidden items-center gap-2.5 text-[#f7f4ee] transition-colors hover:text-[#e3cca8] md:flex"
          >
            <span className="grid size-9 place-items-center rounded-full border border-[#c5a880]/50 text-[#c5a880]">
              <Phone className="size-4" aria-hidden />
            </span>
            <span className="leading-none">
              <span className="block text-[10px] font-semibold tracking-[0.2em] text-[#c5a880] uppercase">
                24/7 Helpline
              </span>
              <span className="mt-1 block text-sm font-semibold tabular-nums">+91 77996 67934</span>
            </span>
          </a>

          <a
            href={resolveHref('#download-app')}
            className="hidden sm:inline-flex items-center justify-center gap-2 rounded-full bg-[#e3cca8] hover:bg-[#c5a880] text-[#023526] font-semibold text-xs px-5 py-2.5 transition-all cursor-pointer shadow-sm active:scale-95"
          >
            <Download className="size-3.5" aria-hidden />
            <span>Download App</span>
          </a>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            className="grid size-10 cursor-pointer place-items-center rounded-full border border-[#c5a880]/50 text-[#f7f4ee] xl:hidden"
          >
            {mobileMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="xl:hidden bg-[#023526]/98 border-t border-[#c5a880]/20 px-5 py-5 space-y-2 backdrop-blur-xl">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={resolveHref(link.href)}
              onClick={() => setMobileMenuOpen(false)}
              className="block border-b border-white/10 py-3 text-base font-semibold text-[#f7f4ee] hover:text-[#e3cca8]"
            >
              {link.label}
            </a>
          ))}
          <Link
            href="/contact-us"
            onClick={() => setMobileMenuOpen(false)}
            className="block border-b border-white/10 py-3 text-base font-semibold text-[#e3cca8]"
          >
            Contact &amp; Support
          </Link>
          <div className="pt-3 flex flex-col gap-2.5">
            <a
              href={resolveHref('#download-app')}
              onClick={() => setMobileMenuOpen(false)}
              className="w-full py-3 rounded-full bg-[#e3cca8] hover:bg-[#c5a880] text-[#023526] font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
            >
              <Download className="size-3.5" aria-hidden />
              <span>Download App</span>
            </a>
            <a
              href="tel:+917799667934"
              className="flex items-center justify-center gap-2 py-2 text-xs font-semibold text-[#f7f4ee]"
            >
              <Phone className="size-4 text-[#c5a880]" /> +91 77996 67934
            </a>
          </div>
        </div>
      )}
    </header>
  );
}

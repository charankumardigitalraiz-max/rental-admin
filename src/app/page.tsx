'use client';

import React, { useEffect, useState } from 'react';
import Navbar from '@/components/website/ui/Navbar';
import Hero from '@/components/website/Hero';
import FareCalculator from '@/components/website/FareCalculator';
import ServicesSection from '@/components/website/ServicesSection';
import ValetEventShowcase from '@/components/website/ValetEventShowcase';
import DriverPartnerSection from '@/components/website/DriverPartnerSection';
import SafetyVerification from '@/components/website/SafetyVerification';
import TestimonialsSection from '@/components/website/TestimonialsSection';
import DownloadAppSection from '@/components/website/DownloadAppSection';
import FAQSection from '@/components/website/FAQSection';
import Footer from '@/components/website/ui/Footer';
import BookingModal from '@/components/website/BookingModal';
import ScrollReveal, { ScrollProgressBar } from '@/components/website/ScrollReveal';
import '@/components/website/drivonix-luxury.css';

export default function Home() {
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [activeServiceType, setActiveServiceType] = useState('local');
  const [bookingInitialData, setBookingInitialData] = useState<any>(null);

  const handleOpenBooking = (serviceType: string = 'local', initialData?: any) => {
    setActiveServiceType(serviceType);
    if (initialData) setBookingInitialData(initialData);
    setBookingModalOpen(true);
  };

  const handleCloseBooking = () => {
    setBookingModalOpen(false);
    setBookingInitialData(null);
  };

  useEffect(() => {
    const scrollToHash = () => {
      const hash = window.location.hash;
      if (!hash) return;
      const targetId = decodeURIComponent(hash.slice(1));
      if (!targetId) return;

      const attemptScroll = (attemptsLeft: number) => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else if (attemptsLeft > 0) {
          window.setTimeout(() => attemptScroll(attemptsLeft - 1), 100);
        }
      };

      window.setTimeout(() => attemptScroll(10), 120);
    };

    scrollToHash();
    window.addEventListener('hashchange', scrollToHash);
    return () => window.removeEventListener('hashchange', scrollToHash);
  }, []);

  return (
    <div className="drivonix-luxury min-h-screen flex flex-col bg-[#faf8f5]">
      <ScrollProgressBar />
      <Navbar onOpenBooking={handleOpenBooking} />

      <main className="overflow-x-clip flex-1">
        <Hero onOpenBooking={handleOpenBooking} />

        {/* <ScrollReveal variant="curtain">
          <FareCalculator onOpenBooking={handleOpenBooking} />
        </ScrollReveal> */}

        <ScrollReveal variant="deck">
          <ServicesSection onOpenBooking={handleOpenBooking} />
        </ScrollReveal>

        <ScrollReveal variant="curtain">
          <ValetEventShowcase onOpenBooking={handleOpenBooking} />
        </ScrollReveal>

        <ScrollReveal variant="split-left">
          <DriverPartnerSection />
        </ScrollReveal>

        <ScrollReveal variant="split-right">
          <SafetyVerification />
        </ScrollReveal>

        <ScrollReveal variant="deck">
          <TestimonialsSection />
        </ScrollReveal>

        <ScrollReveal variant="curtain">
          <DownloadAppSection />
        </ScrollReveal>

        <ScrollReveal variant="split-left">
          <FAQSection />
        </ScrollReveal>
      </main>

      <Footer onOpenBooking={handleOpenBooking} />

      <BookingModal
        isOpen={bookingModalOpen}
        onClose={handleCloseBooking}
        serviceType={activeServiceType}
        initialData={bookingInitialData}
      />
    </div>
  );
}

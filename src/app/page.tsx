'use client';

import React, { useState } from 'react';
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

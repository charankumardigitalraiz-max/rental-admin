'use client';

import React, { useState } from 'react';
import Navbar from '@/components/website/ui/Navbar';
import Footer from '@/components/website/ui/Footer';
import '@/components/website/drivonix-luxury.css';
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  Send,
  CheckCircle2,
  AlertCircle,
  Search,
  MessageCircle,
  ArrowRight,
  Headphones,
  Copy,
  Check,
  Loader2,
} from 'lucide-react';

export default function ContactSupportContent() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [bookingId, setBookingId] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedTicket, setSubmittedTicket] = useState<{
    ticketId: string;
    name: string;
    category: string;
    createdAt: string;
  } | null>(null);
  const [copiedTicket, setCopiedTicket] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const [lookupId, setLookupId] = useState('');
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [lookupResult, setLookupResult] = useState<any>(null);
  const [lookupError, setLookupError] = useState('');

  const handleSubmitQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/common/support-query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          phone,
          category: 'Booking Support',
          subject,
          message,
          bookingId,
          priority: 'Normal',
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        setSubmitError(json.error || 'Failed to submit query. Please try again.');
      } else {
        setSubmittedTicket(json.data);
      }
    } catch {
      setSubmitError('Network error. Please verify your connection or call our 24/7 hotline.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLookupTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupId.trim()) return;
    setLookupError('');
    setLookupResult(null);
    setIsLookingUp(true);

    try {
      const res = await fetch(`/api/common/support-query?ticketId=${encodeURIComponent(lookupId.trim())}`);
      const json = await res.json();
      if (!res.ok || !json.success) {
        setLookupError(json.error || 'Ticket not found.');
      } else {
        setLookupResult(json.data);
      }
    } catch {
      setLookupError('Failed to query ticket status.');
    } finally {
      setIsLookingUp(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedTicket(true);
    setTimeout(() => setCopiedTicket(false), 2000);
  };

  const handleEmailClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const emailAddress = 'drivonix2@gmail.com';
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(emailAddress).catch(() => { });
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2500);
    }

    const isMobile =
      typeof navigator !== 'undefined' &&
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    if (!isMobile && typeof window !== 'undefined') {
      e.preventDefault();
      window.open(
        `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(emailAddress)}`,
        '_blank',
        'noopener,noreferrer',
      );
    }
  };

  return (
    <div className="drivonix-luxury min-h-screen flex flex-col bg-[#faf8f5] text-slate-800 selection:bg-[#c5a880] selection:text-white">
      <Navbar alwaysSolid />

      {/* Hero Header */}
      <div className="relative pt-24 pb-5 bg-gradient-to-b from-[#023526]/8 via-[#faf8f5] to-[#faf8f5] ">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-[#023526] text-xs font-semibold tracking-wide uppercase mb-4">
            <Headphones className="w-3.5 h-3.5 text-[#9c7f56]" />
            <span>24/7 Concierge &amp; Support</span>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-[#023526] tracking-[-0.025em] leading-[1.12] mb-3">
            We’re Here to Help.{' '}
            <span className="bg-gradient-to-r from-[#023526] via-[#8c6d43] to-[#c5a880] bg-clip-text text-transparent">
              Every Step of the Way.
            </span>
          </h1>

          <p className="text-slate-600 text-sm sm:text-base leading-relaxed max-w-2xl mx-auto">
            Reach our Hyderabad dispatch desk directly or submit a support query below.
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-2 pb-12 w-full flex-1 space-y-10">
        {/* Top 4 Direct Contact Channels */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <a
            href="tel:+917799667934"
            className="rounded-lg p-4 bg-gradient-to-br from-white via-emerald-50/80 to-emerald-100 border border-emerald-200 hover:border-emerald-400 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group"
          >
            <div>
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center justify-center mb-2.5">
                <Phone className="w-4 h-4" />
              </div>
              <h3 className="font-semibold text-slate-900 text-sm">24/7 Helpline</h3>
              <p className="text-slate-600 text-xs mt-1">Immediate dispatch support.</p>
            </div>
            <div className="mt-3 pt-2.5 border-t border-emerald-200/70 flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-emerald-950 tabular-nums">+91 77996 67934</span>
              <span className="w-6 h-6 rounded-full bg-emerald-700 text-white flex items-center justify-center shrink-0 group-hover:translate-x-0.5 transition-transform">
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </a>

          <a
            href="https://wa.me/917799667934"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg p-4 bg-gradient-to-br from-white via-sky-50/80 to-sky-100 border border-sky-200 hover:border-sky-400 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group"
          >
            <div>
              <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-800 border border-sky-200 flex items-center justify-center mb-2.5">
                <MessageCircle className="w-4 h-4" />
              </div>
              <h3 className="font-semibold text-slate-900 text-sm">WhatsApp Concierge</h3>
              <p className="text-slate-600 text-xs mt-1">Quick chat with dispatch.</p>
            </div>
            <div className="mt-3 pt-2.5 border-t border-sky-200/70 flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-sky-950">Chat on WhatsApp</span>
              <span className="w-6 h-6 rounded-full bg-sky-700 text-white flex items-center justify-center shrink-0 group-hover:translate-x-0.5 transition-transform">
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </a>

          <a
            href="mailto:drivonix2@gmail.com"
            onClick={handleEmailClick}
            className="rounded-lg p-4 bg-gradient-to-br from-white via-amber-50/80 to-amber-100 border border-amber-200 hover:border-amber-400 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group cursor-pointer"
          >
            <div>
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 border border-amber-200 flex items-center justify-center mb-2.5">
                <Mail className="w-4 h-4" />
              </div>
              <h3 className="font-semibold text-slate-900 text-sm">Email Support</h3>
              <p className="text-slate-600 text-xs mt-1">
                {copiedEmail ? 'Email copied & compose opened.' : 'Billing & inquiries.'}
              </p>
            </div>
            <div className="mt-3 pt-2.5 border-t border-amber-200/70 flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-amber-950 truncate">drivonix2@gmail.com</span>
              <span className="w-6 h-6 rounded-full bg-amber-700 text-white flex items-center justify-center shrink-0 group-hover:translate-x-0.5 transition-transform">
                {copiedEmail ? <Check className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
              </span>
            </div>
          </a>

          <div className="rounded-lg p-4 bg-gradient-to-br from-white via-indigo-50/80 to-indigo-100 border border-indigo-200 shadow-xs flex flex-col justify-between">
            <div>
              <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-800 border border-indigo-200 flex items-center justify-center mb-2.5">
                <MapPin className="w-4 h-4" />
              </div>
              <h3 className="font-semibold text-slate-900 text-sm">Hyderabad Office</h3>
              <p className="text-slate-600 text-xs mt-1 leading-relaxed">
                11-3-357/16/4/A, Parsigutta, Secunderabad, Hyderabad
              </p>
            </div>
            <div className="mt-3 pt-2.5 border-t border-indigo-200/70 flex items-center gap-1.5 text-xs text-indigo-950 font-bold">
              <Clock className="w-3.5 h-3.5 text-indigo-700" />
              <span>Open 24/7</span>
            </div>
          </div>
        </div>

        {/* 2-Column Layout: Support Query Form + Ticket Tracker */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Support Query Form */}
          <div className="lg:col-span-7 bg-white rounded-lg p-6 sm:p-8 border border-stone-200/90 shadow-sm relative overflow-hidden">
            {/* <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-[#023526] via-[#c5a880] to-[#023526]" /> */}

            {!submittedTicket ? (
              <>
                <div className="mb-6 pb-4 border-b border-stone-100">
                  <h2 className="text-xl font-semibold text-slate-900">Send a Support Query</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Submit your request to receive a tracked ticket ID.
                  </p>
                </div>

                {submitError && (
                  <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                    <span>{submitError}</span>
                  </div>
                )}

                <form onSubmit={handleSubmitQuery} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#023526] mb-1.5">
                        Full Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Charan Reddy"
                        className="w-full h-11 px-3.5 bg-white border border-stone-200 rounded-md text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#023526] focus:ring-2 focus:ring-[#023526]/10 transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#023526] mb-1.5">
                        Phone Number <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 77996 67934"
                        className="w-full h-11 px-3.5 bg-white border border-stone-200 rounded-md text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#023526] focus:ring-2 focus:ring-[#023526]/10 transition-all"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#023526] mb-1.5">
                        Email Address <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full h-11 px-3.5 bg-white border border-stone-200 rounded-md text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#023526] focus:ring-2 focus:ring-[#023526]/10 transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#023526] mb-1.5">
                        Booking ID <span className="text-slate-400 font-normal">(Optional)</span>
                      </label>
                      <input
                        type="text"
                        value={bookingId}
                        onChange={(e) => setBookingId(e.target.value)}
                        placeholder="e.g. BKG-98214"
                        className="w-full h-11 px-3.5 bg-white border border-stone-200 rounded-md text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#023526] focus:ring-2 focus:ring-[#023526]/10 transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#023526] mb-1.5">
                      Subject <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Brief summary of your inquiry"
                      className="w-full h-11 px-3.5 bg-white border border-stone-200 rounded-md text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#023526] focus:ring-2 focus:ring-[#023526]/10 transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#023526] mb-1.5">
                      Message <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Describe your query or requirement..."
                      className="w-full px-3.5 py-3 bg-white border border-stone-200 rounded-md text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#023526] focus:ring-2 focus:ring-[#023526]/10 transition-all resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full h-12 px-6 rounded-full font-semibold text-sm bg-[#023526] hover:bg-[#034432] disabled:opacity-70 text-white shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-[#e3cca8]" />
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4 text-[#e3cca8]" />
                        <span>Submit Support Query</span>
                      </>
                    )}
                  </button>
                </form>
              </>
            ) : (
              <div className="py-8 text-center space-y-5">
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center mx-auto border border-emerald-300">
                  <CheckCircle2 className="w-7 h-7" />
                </div>

                <div>
                  <h3 className="text-xl font-semibold text-slate-900">Query Logged Successfully</h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-md mx-auto">
                    Thank you, <span className="font-semibold text-slate-900">{submittedTicket.name}</span>. Our Hyderabad support team will respond shortly.
                  </p>
                </div>

                <div className="inline-flex items-center gap-3 p-3.5 px-5 rounded-2xl bg-stone-50 border border-stone-200/90 text-left">
                  <div>
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                      Ticket ID
                    </span>
                    <span className="text-base font-bold text-[#023526] font-mono">
                      {submittedTicket.ticketId}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(submittedTicket.ticketId)}
                    className="p-2 rounded-lg bg-white border border-stone-200 text-slate-600 hover:text-slate-900 cursor-pointer"
                    title="Copy Ticket ID"
                  >
                    {copiedTicket ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedTicket(null);
                      setSubject('');
                      setMessage('');
                      setBookingId('');
                    }}
                    className="px-6 py-2.5 bg-[#023526] text-white rounded-xl text-xs font-semibold hover:bg-[#034432] cursor-pointer"
                  >
                    Submit Another Query
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Track Ticket Status + Animated Concierge Card */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-xl p-6 bg-white border border-stone-200/90 shadow-sm hover:shadow-md transition-shadow duration-300 relative overflow-hidden">
              <div className="absolute top-0 inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-[#c5a880]/70 to-transparent" />
              <div className="flex items-center justify-between gap-2.5 mb-4 pb-3 border-b border-stone-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200/70 flex items-center justify-center">
                    <Search className="w-3.5 h-3.5 text-[#023526]" />
                  </div>
                  <h3 className="font-semibold text-slate-900 text-sm">Track Ticket Status</h3>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-[10px] font-semibold text-emerald-800">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 live-dot-pulse" />
                  Live
                </span>
              </div>

              <form onSubmit={handleLookupTicket} className="space-y-3">
                <p className="text-xs text-slate-500 font-medium">
                  Enter your ticket reference ID to check its current status:
                </p>
                <div className="flex items-stretch rounded-md border border-stone-200 bg-white overflow-hidden focus-within:border-[#023526] focus-within:ring-2 focus-within:ring-[#023526]/10 transition-all">
                  <input
                    type="text"
                    value={lookupId}
                    onChange={(e) => setLookupId(e.target.value.toUpperCase())}
                    placeholder="e.g. DR-Q-123456"
                    className="flex-1 min-w-0 h-11 px-3.5 bg-transparent text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={isLookingUp}
                    className="h-11 px-5 bg-[#023526] text-white text-xs font-semibold hover:bg-[#034432] disabled:opacity-70 cursor-pointer transition-colors shrink-0 flex items-center justify-center"
                  >
                    {isLookingUp ? <Loader2 className="w-4 h-4 animate-spin text-[#c5a880]" /> : 'Track'}
                  </button>
                </div>
              </form>

              {lookupError && (
                <div className="anim-card-reveal mt-3 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-600" />
                  <span>{lookupError}</span>
                </div>
              )}

              {lookupResult && (
                <div className="anim-card-reveal mt-4 p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 text-xs space-y-2">
                  <div className="flex items-center justify-between font-semibold text-slate-900">
                    <span className="font-mono text-[#023526]">{lookupResult.ticketId}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10.5px] bg-emerald-200 text-emerald-900 font-bold uppercase">
                      {lookupResult.status}
                    </span>
                  </div>
                  <div className="text-slate-600 font-medium">
                    <span className="font-semibold text-slate-700">Subject:</span> {lookupResult.subject}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Created on {new Date(lookupResult.createdAt).toLocaleDateString()} at{' '}
                    {new Date(lookupResult.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              )}
            </div>

            {/* Animated Luxury Dispatch Illustration */}
            <div className="rounded-xl overflow-hidden border border-[#c5a880]/30 bg-gradient-to-br from-[#023526] via-[#033d2c] to-[#012218] shadow-elegant relative">
              <div className="pointer-events-none absolute -top-14 -right-14 w-44 h-44 rounded-full bg-[#c5a880]/15 blur-2xl" />
              <div className="pointer-events-none absolute -bottom-14 -left-14 w-44 h-44 rounded-full bg-emerald-400/10 blur-2xl" />

              <svg
                viewBox="0 0 420 270"
                className="w-full h-auto block"
                role="img"
                aria-label="Animated Drivonix 24/7 Chauffeur Dispatch Illustration"
              >
                <defs>
                  <linearGradient id="drivonix-gold-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#c5a880" stopOpacity="0.25" />
                    <stop offset="50%" stopColor="#e3cca8" stopOpacity="0.95" />
                    <stop offset="100%" stopColor="#c5a880" stopOpacity="0.25" />
                  </linearGradient>
                  <radialGradient id="drivonix-hub-glow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#e3cca8" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#023526" stopOpacity="0" />
                  </radialGradient>
                  <pattern id="drivonix-grid" width="28" height="28" patternUnits="userSpaceOnUse">
                    <path
                      d="M 28 0 L 0 0 0 28"
                      fill="none"
                      stroke="#c5a880"
                      strokeOpacity="0.08"
                      strokeWidth="1"
                    />
                  </pattern>
                </defs>

                {/* Subtle Luxury Map Grid */}
                <rect width="420" height="270" fill="url(#drivonix-grid)" />

                {/* Horizon City Silhouette */}
                <path
                  d="M0 218 L26 218 L26 196 L44 196 L44 218 L58 218 L58 184 L82 184 L82 218 L98 218 L98 202 L118 202 L118 218 L142 218 L142 178 L166 178 L166 218 L192 218 L192 194 L214 194 L214 218 L244 218 L244 182 L270 182 L270 218 L292 218 L292 198 L316 198 L316 218 L342 218 L342 174 L366 174 L366 218 L384 218 L384 196 L402 196 L402 218 L420 218 L420 270 L0 270 Z"
                  fill="#011e15"
                  fillOpacity="0.55"
                />

                {/* Central Concierge Radar Glow & Rotating Orbital Rings */}
                <circle cx="210" cy="112" r="78" fill="url(#drivonix-hub-glow)" />
                <g transform="translate(210, 112)">
                  <circle
                    r="64"
                    fill="none"
                    stroke="#c5a880"
                    strokeOpacity="0.28"
                    strokeWidth="1.2"
                    strokeDasharray="6 6"
                    className="anim-orbit-slow"
                  />
                  <circle
                    r="46"
                    fill="none"
                    stroke="#e3cca8"
                    strokeOpacity="0.38"
                    strokeWidth="1.2"
                    strokeDasharray="3 5"
                    className="anim-orbit-reverse"
                  />
                  <circle r="28" fill="#023526" stroke="#e3cca8" strokeOpacity="0.65" strokeWidth="1.5" />

                  {/* Floating Headset Emblem */}
                  <g className="anim-float-subtle">
                    <path
                      d="M-10 2 V-3 A10 10 0 0 1 10 -3 V2"
                      fill="none"
                      stroke="#e3cca8"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <rect x="-13" y="0" width="4.5" height="8" rx="2" fill="#e3cca8" />
                    <rect x="8.5" y="0" width="4.5" height="8" rx="2" fill="#e3cca8" />
                    <path
                      d="M10 8 Q10 13 3 13"
                      fill="none"
                      stroke="#e3cca8"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  </g>

                  {/* Signal Waves */}
                  <path
                    d="M-36 -18 A40 40 0 0 1 -36 18"
                    fill="none"
                    stroke="#e3cca8"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    className="anim-signal-wave"
                  />
                  <path
                    d="M36 -18 A40 40 0 0 0 36 18"
                    fill="none"
                    stroke="#e3cca8"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    className="anim-signal-wave"
                  />
                </g>

                {/* Animated Route Curve */}
                <path
                  id="drivonix-route-path"
                  d="M 48 212 C 115 170, 155 224, 210 198 C 265 172, 305 220, 372 192"
                  fill="none"
                  stroke="#c5a880"
                  strokeOpacity="0.25"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <path
                  d="M 48 212 C 115 170, 155 224, 210 198 C 265 172, 305 220, 372 192"
                  fill="none"
                  stroke="url(#drivonix-gold-grad)"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  className="anim-route-dash"
                />

                {/* Origin Pin (Left) with Pulsing Radar */}
                <g transform="translate(48, 212)">
                  <circle r="10" fill="none" stroke="#34d399" strokeWidth="1.5" className="anim-radar-ring" />
                  <circle r="10" fill="none" stroke="#34d399" strokeWidth="1.2" className="anim-radar-ring-delayed" />
                  <circle r="5" fill="#10b981" stroke="#ffffff" strokeWidth="1.5" />
                </g>

                {/* Destination Pin (Right) with Pulsing Radar */}
                <g transform="translate(372, 192)">
                  <circle r="10" fill="none" stroke="#e3cca8" strokeWidth="1.5" className="anim-radar-ring" />
                  <circle r="10" fill="none" stroke="#e3cca8" strokeWidth="1.2" className="anim-radar-ring-delayed" />
                  <circle r="5" fill="#e3cca8" stroke="#023526" strokeWidth="1.5" />
                </g>

                {/* Moving Luxury Chauffeur Car Along Route */}
                <g>
                  <animateMotion dur="5.5s" repeatCount="indefinite" rotate="auto">
                    <mpath href="#drivonix-route-path" />
                  </animateMotion>
                  <rect x="-13" y="-8" width="26" height="14" rx="5" fill="#e3cca8" stroke="#023526" strokeWidth="1.5" />
                  <rect x="-7" y="-5.5" width="14" height="6" rx="2.5" fill="#023526" />
                  <circle cx="-7" cy="6" r="2.6" fill="#023526" stroke="#e3cca8" strokeWidth="1.2" />
                  <circle cx="7" cy="6" r="2.6" fill="#023526" stroke="#e3cca8" strokeWidth="1.2" />
                </g>
              </svg>

              {/* Minimal Caption Strip */}
              <div className="px-5 py-3 bg-[#011e15]/80 border-t border-[#c5a880]/20 flex items-center justify-between text-[11px] text-emerald-100/85">
                <span className="inline-flex items-center gap-2 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 live-dot-pulse" />
                  <span>24/7 Hyderabad Dispatch Live</span>
                </span>
                <span className="text-[#e3cca8] font-medium">Chauffeur &amp; Valet Concierge</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}

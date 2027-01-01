'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useRentalStore } from '@/store/useRentalStore';
import { useNotificationStore } from '@/store/useNotificationStore';
import { useToast } from '@/context/ToastContext';
import { useAuth } from '@/context/AuthContext';
import {
  Search,
  Mic,
  MicOff,
  Bell,
  Plus,
  ShieldCheck,
  ChevronDown,
  UserCheck,
  Car,
  User,
  Settings,
  LogOut,
  PanelLeftOpen,
} from 'lucide-react';
import { useSidebarStore } from '@/store/useSidebarStore';

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { adminUsers } = useRentalStore();
  const {
    notifications,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
  } = useNotificationStore();
  const { toast } = useToast();
  const { user: authUser, logout: authLogout } = useAuth();

  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isListening, setIsListening] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const toggleVoiceSearch = (e: React.MouseEvent) => {
    e.stopPropagation();

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const SpeechRecognition =
      typeof window !== 'undefined'
        ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
        : null;

    if (!SpeechRecognition) {
      toast.warning(
        'Voice Search Unavailable',
        'Your browser does not support voice recognition.'
      );
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-IN';
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
        setSearchOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 0);
      };

      recognition.onresult = (event: any) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0]?.transcript || '';
        }
        setSearchQuery(transcript.trim());
      };

      recognition.onerror = (event: any) => {
        setIsListening(false);
        if (event.error === 'not-allowed') {
          toast.error('Microphone Blocked', 'Please allow microphone access to use voice search.');
        } else if (event.error !== 'aborted' && event.error !== 'no-speech') {
          toast.error('Voice Search Error', 'Could not capture audio. Please try again.');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      toast.error('Voice Search Error', 'Could not start voice recognition.');
    }
  };

  const quickNavItems = [
    { title: 'Dashboard Overview', category: 'Overview', href: '/admin/dashboard', keywords: 'home metrics stats revenue' },
    { title: 'Live Operations Center', category: 'Overview', href: '/admin/live-operations', keywords: 'live trips tracking dispatch online' },
    { title: 'Driver Bookings', category: 'Bookings', href: '/admin/driver-bookings', keywords: 'trips orders rides local outstation' },
    { title: 'Driver To Driver Bookings', category: 'Bookings', href: '/admin/d-to-d-bookings', keywords: 'd2d peer transfer' },
    { title: 'Valet Bookings', category: 'Bookings', href: '/admin/valet-bookings', keywords: 'events parking wedding corporate' },
    { title: 'Job Postings', category: 'Bookings', href: '/admin/job-postings', keywords: 'permanent monthly salary jobs' },
    { title: 'All Drivers', category: 'Fleet', href: '/admin/drivers', keywords: 'driver directory list fleet' },
    { title: 'Pending Drivers', category: 'Fleet', href: '/admin/drivers/pending', keywords: 'approval onboarding verify kyc' },
    { title: 'Approved Drivers', category: 'Fleet', href: '/admin/drivers/approved', keywords: 'verified active drivers' },
    { title: 'Online Duty Drivers', category: 'Fleet', href: '/admin/drivers/online', keywords: 'available duty online' },
    { title: 'Duty & Face Logs', category: 'Fleet', href: '/admin/drivers/duty-verifications', keywords: 'selfie verification face check' },
    { title: 'Suspended Drivers', category: 'Fleet', href: '/admin/drivers/suspended', keywords: 'blocked rejected inactive' },
    { title: 'Subscribed Drivers', category: 'Fleet', href: '/admin/driver-subscriptions', keywords: 'pass active expiring expired' },
    { title: 'Valet Staff Roster', category: 'Fleet', href: '/admin/valet-staff', keywords: 'attendants staff roster' },
    { title: 'Customers', category: 'Users', href: '/admin/customers', keywords: 'users clients accounts' },
    { title: 'Driver & Valet Prices', category: 'Settings', href: '/admin/pricing', keywords: 'tariff fare rates surge' },
    { title: 'Permanent Jobs', category: 'Settings', href: '/admin/permanent-jobs', keywords: 'packages salary shift' },
    { title: 'Charges & Limits', category: 'Settings', href: '/admin/charges-limits', keywords: 'refer earn rejection penalty job posting fee' },
    { title: 'Payment Config', category: 'Settings', href: '/admin/payment-config', keywords: 'razorpay keys gateway' },
    { title: 'Email Setting', category: 'Settings', href: '/admin/email-setting', keywords: 'smtp mail sender' },
    { title: 'Cancellation Policy', category: 'Settings', href: '/admin/cancellation-policy', keywords: 'refund penalty waiting' },
    { title: 'Driver & Staff Payouts', category: 'Finance', href: '/admin/payouts', keywords: 'settlements bank withdrawal' },
    { title: 'Transactions & Logs', category: 'Finance', href: '/admin/transactions', keywords: 'payments ledger commission' },
    { title: 'Subscription Plans', category: 'Finance', href: '/admin/driver-subscription-plans', keywords: 'pass plans pricing' },
    { title: 'Subscription Payments', category: 'Finance', href: '/admin/subscription-payments', keywords: 'pass revenue payments' },
    { title: 'Support Desk', category: 'Support', href: '/admin/support', keywords: 'tickets queries help contact issues' },
    { title: 'User App Banners', category: 'Engagement', href: '/admin/banners', keywords: 'banners carousel promo' },
    { title: 'Driver App Banners', category: 'Engagement', href: '/admin/driver-banners', keywords: 'driver banners promo' },
    { title: 'Staff & Admin Team', category: 'Administration', href: '/admin/admin-users', keywords: 'admins users team staff' },
    { title: 'Login Devices', category: 'Administration', href: '/admin/login-devices', keywords: 'sessions devices logout security' },
    { title: 'Roles & Permissions', category: 'Administration', href: '/admin/roles-permissions', keywords: 'rbac access matrix' },
    { title: 'My Profile & Security', category: 'Account', href: '/admin/profile', keywords: 'profile password account' },
  ];

  const filteredNavItems = quickNavItems.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.keywords.toLowerCase().includes(q) ||
      item.href.toLowerCase().includes(q)
    );
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 0);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setSearchQuery('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const handleSearchOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setSearchOpen(false);
      }
    };
    if (searchOpen) {
      document.addEventListener('mousedown', handleSearchOutside);
    }
    return () => document.removeEventListener('mousedown', handleSearchOutside);
  }, [searchOpen]);

  // Sync notifications from API via Zustand
  useEffect(() => {
    fetchNotifications({ limit: 8 });
  }, [fetchNotifications]);

  const handleNotificationClick = (id: string) => {
    markAsRead(id);
  };

  const handleMarkAllClick = () => {
    markAllAsRead();
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsProfileMenuOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setIsNotificationsOpen(false);
      }
    };
    if (isProfileMenuOpen || isNotificationsOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isProfileMenuOpen, isNotificationsOpen]);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const currentAdmin = authUser || adminUsers[0] || {
    name: 'Rajesh K. Varma',
    role: 'Super Admin',
    avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=200&q=80',
    email: 'admin@drivepulse.com',
  };

  const pageTitles: Record<string, { title: string; subtitle: string }> = {
    '/admin/dashboard': {
      title: 'Platform Overview & Performance',
      subtitle: 'Real-time driver bookings, valet events, active subscriptions, and revenue metrics',
    },
    '/admin/driver-bookings': {
      title: 'Driver Bookings Lifecycle',
      subtitle: 'Monitor and manage local and outstation driver bookings for customer vehicles',
    },
    '/admin/driver-requests': {
      title: 'Driver Search & Dispatch Requests',
      subtitle: 'Live bookings searching for eligible nearby subscription-active drivers',
    },
    '/admin/drivers': {
      title: 'Driver Directory & Verification',
      subtitle: 'Approve, reject, manage online/duty status, and monitor driver subscriptions',
    },
    '/admin/drivers/pending': {
      title: 'Pending Driver Onboarding',
      subtitle: 'Review license documents and verify driver background applications',
    },
    '/admin/drivers/approved': {
      title: 'Approved Active Drivers',
      subtitle: 'Active fleet roster with verified credentials and duty status',
    },
    '/admin/drivers/online': {
      title: 'Online Duty Fleet',
      subtitle: 'Real-time active duty drivers ready for dispatch',
    },
    '/admin/drivers/duty-verifications': {
      title: 'Driver Duty & Face Verification Logs',
      subtitle: 'Review live selfie authentication and face-match checks before drivers start duty',
    },
    '/admin/drivers/suspended': {
      title: 'Suspended Account Roster',
      subtitle: 'Blocked or suspended driver profiles requiring administrative review',
    },
    '/admin/d-to-d-bookings': {
      title: 'Driver To Driver Bookings',
      subtitle: 'Monitor and dispatch driver-to-driver assignments, trip transfers, and on-demand fulfillment',
    },
    '/admin/drivers/d-to-d-bookings': {
      title: 'Driver To Driver Bookings',
      subtitle: 'Monitor and dispatch driver-to-driver assignments, trip transfers, and on-demand fulfillment',
    },
    '/admin/driver-subscription-plans': {
      title: 'Driver Subscription Plans',
      subtitle: 'Create and configure subscription passes (Basic, Premium, Professional)',
    },
    '/admin/driver-subscriptions': {
      title: 'Driver Subscription Passes',
      subtitle: 'Track driver active passes, upcoming expirations, and subscription validity',
    },
    '/admin/subscription-payments': {
      title: 'Subscription Payment Transactions',
      subtitle: 'Driver pass purchase transactions and payment gateway logs',
    },
    '/admin/transactions': {
      title: 'Transactions & Payment Logs',
      subtitle: 'Comprehensive audit list of customer ride payments, valet billing, and driver payouts',
    },
    '/admin/wallet': {
      title: 'User Wallet & Savings Management',
      subtitle: 'Monitor customer & driver savings balances, promotional cashbacks, top-ups, and balance adjustments',
    },
    '/admin/customers': {
      title: 'Customer Directory & Profiles',
      subtitle: 'Manage customer accounts, lifetime spend, booking history, and account standing',
    },
    '/admin/customer-vehicles': {
      title: 'Customer Vehicles Directory',
      subtitle: 'Verified private vehicles, transmission specs, fuel types, and digital driver authorizations',
    },
    '/admin/damage-claims': {
      title: 'Vehicle Damage & Incident Claims Desk',
      subtitle: 'Pre-trip vs post-trip photo inspection comparison, repair estimates, and driver payout holds',
    },
    '/admin/valet-bookings': {
      title: 'Valet Event Bookings',
      subtitle: 'Event valet parking requests, venue locations, and staff requirements',
    },
    '/admin/job-postings': {
      title: 'Job Postings',
      subtitle: 'All permanent & monthly driver job postings created by customers',
    },
    '/admin/valet-staff': {
      title: 'Valet Event Staff Roster',
      subtitle: 'Manage professional valet drivers, duty status, shift assignments, and ratings',
    },
    '/admin/pricing': {
      title: 'Driver & Vallet Prices',
      subtitle: 'Configure hourly tariffs, outstation rates, valet pricing, and surge multipliers',
    },
    '/admin/charges-limits': {
      title: 'Charges & Limits',
      subtitle: 'Configure Refer & Earn program rules and referral payout amounts',
    },
    '/admin/cancellation-policy': {
      title: 'Cancellation Policy',
      subtitle: 'Configure customer cancellation fees, driver penalties, and pickup waiting charges',
    },
    '/admin/permanent-jobs': {
      title: 'Permanent Jobs',
      subtitle: 'Configure permanent driver hiring packages, duty shifts, and pricing structure',
    },
    '/admin/payouts': {
      title: 'Driver & Staff Payout Settlements',
      subtitle: 'Weekly payout batching, commission deductions, tax calculations, and bank disbursement',
    },
    '/admin/disputes': {
      title: 'Support & Dispute Operations Center',
      subtitle: 'Resolve ride cancellations, vehicle damage claims, payment disputes, and lost items',
    },
    '/admin/assignments': {
      title: 'Centralized Assignment Hub',
      subtitle: 'Dual management for Driver-on-Demand matching and Valet Event Staff allocation',
    },
    '/admin/live-operations': {
      title: 'Live Operations Center',
      subtitle: 'Real-time monitoring of searching drivers, active trips, and ongoing valet events',
    },
    '/admin/reviews': {
      title: 'Reviews & Ratings Moderation',
      subtitle: 'Customer ratings and feedback for Drivers and Valet Staff',
    },
    '/admin/banners': {
      title: 'User App Banner Management',
      subtitle: 'Upload and organize multiple banner images for Intro Walkthrough, Home Hero, and Home Middle sections',
    },
    '/admin/driver-banners': {
      title: 'Driver App Banner Management',
      subtitle: 'Upload and organize promotional banners for Driver Onboarding, Hero Surge, and Partner Benefits',
    },
    '/admin/notifications': {
      title: 'Notification Center & Dispatch',
      subtitle: 'Broadcast alerts to Customers, Drivers, and Valet Staff',
    },
    '/admin/admin-users': {
      title: 'Staff & Admin Team Management',
      subtitle: 'Manage administrative staff, operational roles, and team permissions',
    },
    '/admin/payment-config': {
      title: 'Payment Configuration',
      subtitle: 'Manage Razorpay API keys, environment mode, and currency settings',
    },
    '/admin/email-setting': {
      title: 'Email & SMTP Settings',
      subtitle: 'Configure outgoing SMTP server and sender credentials',
    },
    '/admin/api-logs': {
      title: 'Live API Logs',
      subtitle: 'Monitor real-time API requests, status codes, and response times',
    },
    '/admin/login-devices': {
      title: 'Login Devices & Active Sessions',
      subtitle: 'Monitor and manage active admin device sessions globally',
    },
    '/admin/profile': {
      title: 'Admin User Profile & Account Settings',
      subtitle: 'Personal information, security credentials, 2FA, and audit logs',
    },
    '/admin/roles-permissions': {
      title: 'Roles & Permission Matrix',
      subtitle: 'Fine-grained access control matrix across all platform modules',
    },
    '/admin/settings': {
      title: 'System & Platform Settings',
      subtitle: 'General business, driver eligibility, subscription, tax, and cancellation settings',
    },
  };

  const getHeaderInfo = () => {
    if (pageTitles[pathname]) return pageTitles[pathname];
    if (pathname.startsWith('/admin/drivers/duty-verifications/')) {
      return {
        title: 'Driver Duty Login & Selfie History',
        subtitle: 'Comprehensive audit log of every duty login, live selfie capture, and facial verification',
      };
    }
    if (pathname.startsWith('/admin/drivers/')) {
      return {
        title: 'Driver Detailed Profile',
        subtitle: 'DL verification documents, subscription status, earnings payout, and ratings',
      };
    }
    if (pathname.startsWith('/admin/customers/')) {
      return {
        title: 'Customer Detailed Profile',
        subtitle: 'Customer contact, active bookings, payment history, and refunds',
      };
    }
    if (pathname.startsWith('/admin/d-to-d-bookings/') || pathname.startsWith('/admin/drivers/d-to-d-bookings/')) {
      return {
        title: 'Driver-to-Driver Booking Details',
        subtitle: 'Peer driver handoff dispatch, source & fulfilling driver assignment, route, and 0% platform fee',
      };
    }
    if (pathname.startsWith('/admin/driver-bookings/')) {
      return {
        title: 'Driver Booking Details',
        subtitle: 'Vehicle information, customer info, driver assignment, timeline, and pricing split',
      };
    }
    if (pathname.startsWith('/admin/customer-vehicles/')) {
      return {
        title: 'Customer Vehicle Details',
        subtitle: 'Vehicle specifications, digital authorization, and driver ride history',
      };
    }
    if (pathname.startsWith('/admin/valet-bookings/')) {
      return {
        title: 'Valet Booking Details',
        subtitle: 'Event venue, valet tickets, assigned staff, and parking capacity',
      };
    }
    if (pathname.startsWith('/admin/valet-staff/')) {
      return {
        title: 'Valet Staff Profile',
        subtitle: 'Staff credentials, event shifts, duty performance, and valet logs',
      };
    }
    if (pathname.startsWith('/admin/transactions/')) {
      return {
        title: 'Transaction Details',
        subtitle: 'Payment gateway status, settlement audit, customer and driver breakdown',
      };
    }
    if (pathname.startsWith('/admin/wallet/')) {
      return {
        title: 'User Wallet Details',
        subtitle: 'User savings balance, ledger history, top-up transactions, and adjustments',
      };
    }
    if (pathname.startsWith('/admin/damage-claims/')) {
      return {
        title: 'Vehicle Damage Claim Details',
        subtitle: 'Pre-trip vs post-trip comparison, repair quotes, and incident review',
      };
    }
    if (pathname.startsWith('/admin/disputes/')) {
      return {
        title: 'Dispute Case Details',
        subtitle: 'Support ticket escalation, user statement, driver report, and resolution',
      };
    }
    if (pathname.startsWith('/admin/job-postings/')) {
      return {
        title: 'Job Posting Details',
        subtitle: 'Posting information, customer contact, assigned driver, and payment status',
      };
    }
    return {
      title: 'DRIVONIX Admin',
      subtitle: 'Manage drivers, valet staff, subscriptions, and platform bookings',
    };
  };

  const currentHeaderInfo = getHeaderInfo();

  const { isCollapsed, isMobileOpen, toggleSidebar } = useSidebarStore();

  return (
    <header className="h-[68px] bg-white/95 backdrop-blur border-b border-[#e5e7eb]/80 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
      {/* Left: Sidebar Toggle + Global Quick Search */}
      <div className="flex flex-1 items-center gap-3 min-w-0">
        {(isCollapsed || !isMobileOpen) && (
          <button
            onClick={toggleSidebar}
            className={`p-2 text-[#6b7280] hover:text-[#6366f1] hover:bg-[#6366f1]/5 rounded-lg transition-colors border border-[#e5e7eb]/80 bg-[#f9fafb] hover:border-[#6366f1]/30 focus:outline-none cursor-pointer shrink-0 ${!isCollapsed ? 'flex lg:hidden' : 'flex'
              }`}
            title="Open / Expand Sidebar"
            aria-label="Open Sidebar"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        )}

        <div ref={searchRef} className="relative w-full max-w-xl">
          {searchOpen ? (
            <div className="flex h-10 w-full items-center gap-2 rounded-xl border border-[#d1d5db] bg-white px-3 shadow-[0_1px_2px_0_rgb(0_0_0/0.03)]">
              <Search className="h-4 w-4 shrink-0 text-[#6b7280]" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isListening ? 'Listening... speak now' : 'Search pages, bookings, drivers, settings...'}
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && filteredNavItems.length > 0) {
                    router.push(filteredNavItems[0].href);
                    setSearchOpen(false);
                    setSearchQuery('');
                  } else if (e.key === 'Escape') {
                    setSearchOpen(false);
                    setSearchQuery('');
                  }
                }}
                className="no-global-focus flex-1 bg-transparent border-0 text-sm text-[#111827] outline-none shadow-none focus:outline-none focus:ring-0 placeholder:text-[#6b7280]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-xs font-medium text-[#6b7280] hover:text-[#111827] cursor-pointer"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={toggleVoiceSearch}
                title={isListening ? 'Stop listening' : 'Search by voice'}
                aria-label={isListening ? 'Stop voice search' : 'Start voice search'}
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                  isListening
                    ? 'bg-[#ef4444]/10 text-[#dc2626] animate-pulse'
                    : 'text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827]'
                }`}
              >
                {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
            </div>
          ) : (
            <div className="flex h-10 w-full items-center gap-2 rounded-xl border border-[#e5e7eb] bg-[#f9fafb] px-3 text-sm text-[#6b7280] transition-colors hover:border-[#d1d5db]">
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(true);
                  setTimeout(() => searchInputRef.current?.focus(), 0);
                }}
                className="flex flex-1 items-center gap-2 min-w-0 text-left hover:text-[#111827] cursor-pointer"
              >
                <Search className="h-4 w-4 shrink-0" />
                <span className="hidden flex-1 text-left sm:inline truncate">
                  Search pages, bookings, drivers, settings...
                </span>
                <span className="flex-1 text-left sm:hidden">Search...</span>
              </button>
              <button
                type="button"
                onClick={toggleVoiceSearch}
                title="Search by voice"
                aria-label="Start voice search"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#6b7280] hover:bg-[#e5e7eb]/70 hover:text-[#111827] transition-colors cursor-pointer"
              >
                <Mic className="h-4 w-4" />
              </button>
              <kbd className="hidden rounded-md border border-[#e5e7eb] bg-white px-1.5 py-0.5 text-[11px] font-semibold text-[#6b7280] sm:inline shrink-0">
                Ctrl K
              </kbd>
            </div>
          )}

          {searchOpen && (
            <div className="absolute left-0 right-0 mt-2 max-h-80 overflow-y-auto rounded-xl border border-[#e5e7eb] bg-white p-1.5 shadow-[0_8px_24px_-6px_rgb(0_0_0/0.14),0_2px_6px_-2px_rgb(0_0_0/0.06)] z-50">
              {filteredNavItems.length === 0 ? (
                <div className="px-3 py-6 text-center text-sm text-[#6b7280]">
                  No matching pages found for &ldquo;{searchQuery}&rdquo;
                </div>
              ) : (
                filteredNavItems.map((item) => (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => {
                      router.push(item.href);
                      setSearchOpen(false);
                      setSearchQuery('');
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-[#f3f4f6] cursor-pointer"
                  >
                    <span className="font-medium text-[#111827] truncate">{item.title}</span>
                    <span className="shrink-0 rounded-full bg-[#6366f1]/10 px-2 py-0.5 text-[11px] font-medium text-[#6366f1]">
                      {item.category}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-3">
        {/* Smart Notifications Popover Dropdown */}
        <div className="relative" ref={notificationsRef}>
          <button
            onClick={() => {
              setIsNotificationsOpen(!isNotificationsOpen);
              setIsProfileMenuOpen(false);
            }}
            className="relative h-9 w-9 flex items-center justify-center text-[#6b7280] hover:text-[#6366f1] hover:bg-[#6366f1]/5 rounded-lg transition-colors border border-[#e5e7eb]/80 bg-[#f9fafb] hover:border-[#6366f1]/30 focus:outline-none cursor-pointer"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#ef4444] ring-2 ring-white"></span>
            )}
          </button>

          {isNotificationsOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-xl border border-slate-200/90 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              {/* Popover Header */}
              <div className="p-3.5 bg-[#f9fafb] border-b border-[#e5e7eb] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-[#6366f1]" />
                  <h4 className="text-xs font-semibold text-[#111827] tracking-tight">Notifications</h4>
                  {unreadCount > 0 && (
                    <span className="px-1.5 py-0.5 bg-[#6366f1]/10 text-[#6366f1] text-[10px] font-semibold rounded-md">
                      {unreadCount} New
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllClick}
                    className="text-[11px] text-[#6366f1] hover:text-[#4f46e5] font-medium transition-colors cursor-pointer"
                  >
                    Mark all as read
                  </button>
                )}
              </div>

              {/* Notifications List */}
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400 font-medium">
                    No recent notifications
                  </div>
                ) : (
                  notifications.slice(0, 5).map((n) => (
                    <div
                      key={n.id}
                      onClick={() => handleNotificationClick(n.id)}
                      className={`p-3 transition-colors cursor-pointer flex items-start gap-3 ${n.read ? 'bg-white hover:bg-slate-50/80' : 'bg-emerald-50/40 hover:bg-emerald-50/70'
                        }`}
                    >
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${n.read
                          ? 'bg-slate-100 text-slate-500'
                          : 'bg-primary-light text-primary border border-primary/20'
                          }`}
                      >
                        <Bell className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <h5 className={`text-xs font-bold truncate ${n.read ? 'text-slate-700' : 'text-slate-900'}`}>
                            {n.title}
                          </h5>
                          <span className="text-[9.5px] text-slate-400 font-mono shrink-0">{n.sentAt}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5 leading-snug">
                          {n.message}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Footer */}
              <div className="p-2.5 bg-slate-50 border-t border-slate-100 text-center">
                <Link
                  href="/admin/notifications"
                  onClick={() => setIsNotificationsOpen(false)}
                  className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
                >
                  View All Notifications & Dispatch Center →
                </Link>
              </div>
            </div>
          )}
        </div>

        <div className="h-6 w-[1px] bg-[#e5e7eb] mx-1 hidden sm:block"></div>

        {/* Admin Profile Smart Adjusting Popover */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => {
              setIsProfileMenuOpen(!isProfileMenuOpen);
              setIsNotificationsOpen(false);
            }}
            className="flex items-center gap-2.5 p-1.5 hover:bg-[#f3f4f6] rounded-lg transition-colors border border-transparent hover:border-[#e5e7eb] focus:outline-none"
            title="My Profile & Options"
          >
            <img
              src={currentAdmin.avatar}
              alt={currentAdmin.name}
              className="w-8 h-8 rounded-full object-cover ring-1 ring-[#e5e7eb]"
            />
            <div className="hidden lg:block text-left">
              <h3 className="text-xs font-semibold text-[#111827] leading-none">{currentAdmin.name}</h3>
              <span className="text-[11px] text-[#6b7280] font-medium">{currentAdmin.role}</span>
            </div>
            <ChevronDown
              className={`w-3.5 h-3.5 text-[#6b7280] hidden lg:block transition-transform duration-200 ${isProfileMenuOpen ? 'rotate-180' : ''
                }`}
            />
          </button>

          {/* Popover Dropdown Menu */}
          {isProfileMenuOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-200/90 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              {/* Header Info */}
              <div className="p-3.5 bg-[#f9fafb] border-b border-[#e5e7eb]">
                <div className="flex items-center gap-3">
                  <img
                    src={currentAdmin.avatar}
                    alt={currentAdmin.name}
                    className="w-10 h-10 rounded-full object-cover ring-1 ring-[#e5e7eb] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs font-semibold text-[#111827] tracking-tight truncate">{currentAdmin.name}</h4>
                    <p className="text-[11px] text-[#6b7280] truncate">
                      {currentAdmin.email || 'rajesh.admin@drivervalet.com'}
                    </p>
                    <span className="inline-block mt-1 px-2 py-0.5 bg-[#6366f1]/10 text-[#6366f1] text-[10px] font-semibold uppercase rounded-md">
                      {currentAdmin.role}
                    </span>
                  </div>
                </div>
              </div>

              {/* Menu Options */}
              <div className="p-1 space-y-0.5">
                <Link
                  href="/admin/profile"
                  onClick={() => setIsProfileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 hover:text-primary hover:bg-emerald-50/70 rounded-lg transition-colors"
                >
                  <User className="w-4 h-4 text-primary" /> My Profile & Security
                </Link>

                <Link
                  href="/admin/admin-users"
                  onClick={() => setIsProfileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 hover:text-primary hover:bg-emerald-50/70 rounded-lg transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 text-[#9c7f56]" /> Staff & Admin Team
                </Link>

                <Link
                  href="/admin/settings"
                  onClick={() => setIsProfileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 hover:text-primary hover:bg-emerald-50/70 rounded-lg transition-colors"
                >
                  <Settings className="w-4 h-4 text-slate-500" /> System Configurations
                </Link>
              </div>

              <div className="my-1 border-t border-slate-100" />

              {/* Logout Option */}
              <div className="p-1">
                <button
                  onClick={async () => {
                    setIsProfileMenuOpen(false);
                    await authLogout();
                    toast.info('Logged Out Successfully', 'You have been signed out of the admin portal.');
                    router.replace('/admin/login');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4 text-rose-600" /> Log Out Account
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

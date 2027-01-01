'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRentalStore } from '@/store/useRentalStore';
import { useDriverStore } from '@/store/useDriverStore';
import { useValetBookingStore } from '@/store/useValetBookingStore';
import { useSidebarStore } from '@/store/useSidebarStore';
import {
  LayoutDashboard,
  Car,
  CalendarCheck,
  Building2,
  Briefcase,
  Users,
  CreditCard,
  Mail,
  Crown,
  Ticket,
  Award,
  Radio,
  ShieldCheck,
  MonitorSmartphone,
  Lock,
  ChevronDown,
  ChevronRight,
  Receipt,
  Banknote,
  SlidersHorizontal,
  LifeBuoy,
  Star,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  Image as ImageIcon,
  Bell,
  Settings,
  Scale,
  Ban,
  Activity,
} from 'lucide-react';

interface MenuItem {
  href: string;
  label: string;
  icon: React.ElementType;
  badge?: number | string;
  id?: string;
}

export default function Sidebar() {
  const pathname = usePathname();
  const {
    driverBookings,
    drivers: mockDrivers,
    customers,
    supportTickets,
    valetStaff,
  } = useRentalStore();
  const { valetBookings, counts: valetCounts } = useValetBookingStore();
  const { drivers: storeDrivers, fetchDrivers: fetchStoreDrivers } = useDriverStore();

  const {
    isCollapsed,
    isMobileOpen,
    toggleCollapse,
    setMobileOpen,
    setCollapsed,
  } = useSidebarStore();

  const [isDriversExpanded, setIsDriversExpanded] = useState(true);
  const [isSettingsExpanded, setIsSettingsExpanded] = useState(true);

  // Fetch real drivers from API on mount
  useEffect(() => {
    fetchStoreDrivers();
  }, [fetchStoreDrivers]);

  // Restore saved collapse preference on client mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('drivepulse_sidebar_collapsed');
      if (saved !== null) {
        setCollapsed(JSON.parse(saved));
      }
    } catch (e) {
      console.error('Failed to read sidebar preference', e);
    }
  }, [setCollapsed]);

  const activeDrivers = storeDrivers.length > 0 ? storeDrivers : mockDrivers;

  const pendingDriverBookings = driverBookings.filter(
    (b) => b.status === 'Searching Driver' || b.status === 'Pending'
  ).length;
  const pendingValetBookings =
    valetCounts != null
      ? (valetCounts.newRequests ?? 0) + (valetCounts.pendingAssignment ?? 0)
      : (valetBookings || []).filter(
        (b) =>
          b.status === 'New Request' ||
          b.status === 'Pending Assignment' ||
          b.status === 'Partially Assigned' ||
          (b.status as string) === 'Pending'
      ).length;
  const pendingDriversCount = activeDrivers.filter(
    (d) => d.status === 'Pending Approval' || (d as any).status === 'pending'
  ).length;
  const approvedDriversCount = activeDrivers.filter(
    (d) => d.status === 'Approved' || (d as any).status === 'verified'
  ).length;
  const onlineDriversCount = activeDrivers.filter(
    (d) => d.dutyStatus === 'Online' || (d as any).isOnline === true
  ).length;
  const suspendedDriversCount = activeDrivers.filter(
    (d) =>
      d.status === 'Suspended' ||
      d.status === 'Rejected' ||
      (d as any).status === 'suspended' ||
      (d as any).status === 'rejected'
  ).length;
  const openSupportTicketsCount = supportTickets?.filter((t) => t.status === 'Open').length || 0;

  const driverSubItems: { href: string; label: string; count: number; badgeColor?: string }[] = [
    { href: '/admin/drivers', label: 'All Drivers', count: activeDrivers.length },
    {
      href: '/admin/drivers/pending',
      label: 'Pending Approval',
      count: pendingDriversCount,
      badgeColor: 'bg-amber-100 text-amber-900 border border-amber-200',
    },
    {
      href: '/admin/drivers/approved',
      label: 'Approved',
      count: approvedDriversCount,
      badgeColor: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
    },
    {
      href: '/admin/drivers/online',
      label: 'Online Duty',
      count: onlineDriversCount,
      badgeColor: 'bg-sky-100 text-sky-800 border border-sky-200',
    },
    {
      href: '/admin/drivers/duty-verifications',
      label: 'Duty & Face Logs',
      count: 2,
      badgeColor: 'bg-amber-100 text-amber-900 border border-amber-200',
    },
    {
      href: '/admin/drivers/suspended',
      label: 'Suspended',
      count: suspendedDriversCount,
      badgeColor: 'bg-rose-100 text-rose-800 border border-rose-200',
    },
  ];

  const settingsSubItems: {
    href: string;
    label: string;
    icon: React.ElementType;
    badge?: number | string;
    badgeColor?: string;
  }[] = [
      {
        href: '/admin/pricing',
        label: 'Driver & Valet Prices',
        icon: SlidersHorizontal,
      },
      {
        href: '/admin/permanent-jobs',
        label: 'Permanent Jobs',
        icon: Briefcase,
        badge: 12,
        badgeColor: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
      },
      {
        href: '/admin/charges-limits',
        label: 'Charges & Limits',
        icon: Scale,
      },
      {
        href: '/admin/payment-config',
        label: 'Payment Config',
        icon: CreditCard,
      },
      {
        href: '/admin/email-setting',
        label: 'Email Setting',
        icon: Mail,
      },
      {
        href: '/admin/cancellation-policy',
        label: 'Cancellation Policy',
        icon: Ban,
      },
      {
        href: '/admin/api-logs',
        label: 'API Logs',
        icon: Activity,
      },
    ];

  const menuGroups: { groupTitle: string; items: MenuItem[] }[] = [
    {
      groupTitle: 'OVERVIEW',
      items: [
        { href: '/admin/dashboard', label: 'Dashboard Overview', icon: LayoutDashboard },
        { href: '/admin/live-operations', label: 'Live Operations Center', icon: Radio },
      ],
    },
    {
      groupTitle: 'SERVICES & BOOKINGS',
      items: [
        {
          href: '/admin/driver-bookings',
          label: 'Driver Bookings',
          icon: CalendarCheck,
          badge: pendingDriverBookings > 0 ? pendingDriverBookings : undefined,
        },
        { href: '/admin/d-to-d-bookings', label: 'Driver To Driver Bookings', icon: CalendarCheck },
        {
          href: '/admin/valet-bookings',
          label: 'Valet Bookings',
          icon: Building2,
          badge: pendingValetBookings > 0 ? pendingValetBookings : undefined,
        },
        { href: '/admin/job-postings', label: 'Job Postings', icon: Briefcase },

      ],
    },
    {
      groupTitle: 'FLEET & USERS',
      items: [
        { href: '/admin/drivers', label: 'Driver Management', icon: Car, id: 'drivers' },
        { href: '/admin/driver-subscriptions', label: 'Subscribed Drivers', icon: Award },
        { href: '/admin/valet-staff', label: 'Valet Staff Roster', icon: Users, badge: valetStaff?.length },
        {
          href: '/admin/customers',
          label: 'Customers',
          icon: Users,
          badge: customers?.length > 0 ? customers.length : undefined,
        },
      ],
    },
    {
      groupTitle: 'SETTINGS',
      items: [
        { href: '/admin/pricing', label: 'Settings', icon: Settings, id: 'settings' },
      ],
    },
    {
      groupTitle: 'FINANCE',
      items: [
        { href: '/admin/payouts', label: 'Driver & Staff Payouts', icon: Banknote },
        { href: '/admin/transactions', label: 'Transactions & Logs', icon: Receipt },
        { href: '/admin/driver-subscription-plans', label: 'Subscription Plans', icon: Ticket },
        { href: '/admin/subscription-payments', label: 'Subscription Payments', icon: CreditCard },
      ],
    },

    {
      groupTitle: 'ENGAGEMENT & SUPPORT',
      items: [
        // {
        //   href: '/admin/disputes',
        //   label: 'Support & Disputes',
        //   icon: LifeBuoy,
        //   badge: openSupportTicketsCount > 0 ? openSupportTicketsCount : undefined,
        // },
        // { href: '/admin/reviews', label: 'Reviews & Ratings', icon: Star },
        // { href: '/admin/notifications', label: 'Push Notifications', icon: Bell },
        { href: '/admin/banners', label: 'User App Banners', icon: ImageIcon },
        { href: '/admin/driver-banners', label: 'Driver App Banners', icon: Car },
      ],
    },
    {
      groupTitle: 'ADMINISTRATION',
      items: [
        { href: '/admin/admin-users', label: 'Staff & Admin Team', icon: ShieldCheck },
        { href: '/admin/login-devices', label: 'Login Devices', icon: MonitorSmartphone },
        { href: '/admin/roles-permissions', label: 'Roles & Permissions', icon: Lock },
      ],
    },
  ];

  const groupTitleClass = 'text-[10px] font-bold tracking-wider text-slate-500 uppercase truncate';
  const navItemActiveClass = 'bg-[#023526]/90 text-white shadow-2xs';
  const navItemSubActiveClass = 'bg-[#023526]/10 text-[#023526] border border-[#023526]/20 shadow-2xs';
  const navItemInactiveClass = 'text-slate-700 hover:text-slate-900 hover:bg-slate-100';
  const navIconActiveClass = 'text-[#c5a880]';
  const navIconSubActiveClass = 'text-[#023526]';
  const navIconInactiveClass = 'text-slate-500 group-hover:text-slate-800';
  const subItemActiveClass = 'bg-[#023526] text-white font-semibold shadow-xs';
  const subItemInactiveClass = 'text-slate-700 hover:text-slate-900 hover:bg-slate-100 font-medium';

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isMobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-40 lg:hidden transition-opacity duration-200"
          aria-hidden="true"
        />
      )}

      {/* Main Sidebar Aside */}
      <aside
        className={`fixed lg:sticky top-0 z-40 h-screen bg-white border-r border-stone-200/80 flex flex-col select-none shadow-xs transition-all duration-300 ease-in-out shrink-0 ${isCollapsed ? 'w-20' : 'w-64'
          } ${isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Brand Header */}
        <div className="h-16 border-b border-stone-200/80 flex items-center justify-between px-3 bg-white">
          <div className={`flex items-center gap-3 min-w-0 ${isCollapsed ? 'mx-auto' : ''}`}>
            <button
              onClick={() => {
                if (isCollapsed) toggleCollapse();
              }}
              className={`w-9 h-9 rounded-full overflow-hidden flex items-center justify-center shadow-2xs border border-slate-200/90 shrink-0 bg-slate-50 ${isCollapsed ? 'cursor-pointer hover:scale-105 transition-transform' : ''
                }`}
              title={isCollapsed ? 'Click to open sidebar' : 'DRIVONIX Admin'}
            >
              <img src="/logo.png" alt="DRIVONIX" className="w-full h-full object-contain" />
            </button>

            {!isCollapsed && (
              <div className="min-w-0 truncate">
                <h1 className="font-extrabold text-slate-900 text-sm leading-tight tracking-tight truncate">
                  DRIVONIX
                </h1>
                <p className="text-[10px] font-semibold text-slate-600 truncate">
                  Admin Control Portal
                </p>
              </div>
            )}
          </div>

          {/* Toggle / Close Buttons */}
          <div className="flex items-center">
            {/* Mobile close button */}
            <button
              onClick={() => setMobileOpen(false)}
              className="lg:hidden p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              title="Close Navigation"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Desktop collapse button */}
            {!isCollapsed && (
              <button
                onClick={toggleCollapse}
                className="hidden lg:flex p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                title="Collapse Sidebar"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Navigation List */}
        <div className="flex-1 overflow-y-auto [&::-webkit-scrollbar]:hidden [scrollbar-width:none] px-3 py-3 space-y-4">
          {menuGroups.map((group, groupIdx) => (
            <div key={groupIdx} className="space-y-1">
              {!isCollapsed ? (
                <div className="px-3 pt-2 pb-1">
                  <h2 className={groupTitleClass}>
                    {group.groupTitle}
                  </h2>
                </div>
              ) : (
                <div
                  className="my-2.5 border-t border-slate-200/80 mx-2"
                  title={group.groupTitle}
                />
              )}

              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;

                  // Driver Management Item (accordion in expanded mode, direct link in collapsed)
                  if (item.id === 'drivers') {
                    const isDriversGroupActive = pathname.startsWith('/admin/drivers');
                    const isDriverSubActive = driverSubItems.some((sub) => pathname === sub.href);

                    if (isCollapsed) {
                      return (
                        <Link
                          key={item.href}
                          href="/admin/drivers"
                          onClick={() => setMobileOpen(false)}
                          title="Driver Management"
                          className={`relative flex items-center justify-center w-10 h-10 mx-auto rounded-md text-xs font-semibold transition-all group ${isDriversGroupActive ? navItemActiveClass : navItemInactiveClass}`}
                        >
                          <Icon
                            className={`w-4 h-4 transition-transform group-hover:scale-105 ${isDriversGroupActive ? navIconActiveClass : navIconInactiveClass}`}
                          />
                          {pendingDriversCount > 0 && (
                            <span className="absolute -top-1 -right-1 px-1.5 py-0.2 min-w-4 text-[9px] font-semibold bg-amber-500 text-white rounded-full flex items-center justify-center ring-2 ring-white">
                              {pendingDriversCount}
                            </span>
                          )}
                        </Link>
                      );
                    }

                    return (
                      <div key={item.href} className="space-y-0.5">
                        <Link
                          href="/admin/drivers"
                          onClick={() => setIsDriversExpanded(true)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-[13px] font-semibold transition-all group ${isDriversGroupActive ? (isDriverSubActive ? navItemSubActiveClass : navItemActiveClass) : navItemInactiveClass}`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Icon
                              className={`w-4 h-4 transition-transform group-hover:scale-105 shrink-0 ${isDriversGroupActive ? (isDriverSubActive ? navIconSubActiveClass : navIconActiveClass) : navIconInactiveClass}`}
                            />
                            <span className="tracking-tight truncate">{item.label}</span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {pendingDriversCount > 0 && !isDriversExpanded && (
                              <span
                                className={`px-1.5 py-0.5 text-[10px] font-semibold rounded-md ${isDriversGroupActive
                                  ? 'bg-[#c5a880] text-slate-900 shadow-2xs'
                                  : 'bg-amber-100 text-amber-900 border border-amber-200'
                                  }`}
                              >
                                {pendingDriversCount}
                              </span>
                            )}
                            <span
                              onClick={(e) => {
                                if (isDriversGroupActive) {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setIsDriversExpanded((prev) => !prev);
                                }
                              }}
                              className="p-0.5 hover:opacity-80 transition-opacity cursor-pointer"
                            >
                              {isDriversExpanded ? (
                                <ChevronDown
                                  className={`w-3.5 h-3.5 ${isDriversGroupActive ? (isDriverSubActive ? 'text-[#023526]' : 'text-[#c5a880]') : 'text-slate-600'
                                    }`}
                                />
                              ) : (
                                <ChevronRight
                                  className={`w-3.5 h-3.5 ${isDriversGroupActive ? (isDriverSubActive ? 'text-[#023526]' : 'text-[#c5a880]') : 'text-slate-600'
                                    }`}
                                />
                              )}
                            </span>
                          </div>
                        </Link>

                        {isDriversExpanded && (
                          <div className="pl-2.5 py-0.5 space-y-0.5 border-l-2 border-slate-200 ml-5 my-1">
                            {driverSubItems.map((sub) => {
                              const isSubActive = pathname === sub.href;
                              return (
                                <Link
                                  key={sub.href}
                                  href={sub.href}
                                  onClick={() => setMobileOpen(false)}
                                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs transition-all group ${isSubActive ? subItemActiveClass : subItemInactiveClass}`}
                                >
                                  <span className="flex items-center gap-2 truncate">
                                    <span
                                      className={`w-1.5 h-1.5 rounded-full shrink-0 transition-colors ${isSubActive ? 'bg-[#c5a880]' : 'bg-slate-500 group-hover:bg-slate-800'
                                        }`}
                                    />
                                    <span className="truncate">{sub.label}</span>
                                  </span>
                                  {sub.count > 0 && (
                                    <span
                                      className={`px-1.5 py-0.2 text-[9.5px] font-bold rounded shrink-0 ${isSubActive
                                        ? 'bg-[#c5a880] text-slate-950'
                                        : sub.badgeColor || 'bg-slate-200/80 text-slate-800 border border-slate-300/80'
                                        }`}
                                    >
                                      {sub.count}
                                    </span>
                                  )}
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  }

                  // Settings Management Item (accordion in expanded mode, direct link in collapsed)
                  if (item.id === 'settings') {
                    const isSettingsGroupActive =
                      pathname.startsWith('/admin/settings') ||
                      pathname.startsWith('/admin/pricing') ||
                      pathname.startsWith('/admin/permanent-jobs') ||
                      pathname.startsWith('/admin/charges-limits') ||
                      pathname.startsWith('/admin/cancellation-policy');
                    const isSettingsSubActive = settingsSubItems.some((sub) => pathname === sub.href);

                    if (isCollapsed) {
                      return (
                        <Link
                          key={item.href}
                          href="/admin/pricing"
                          onClick={() => setMobileOpen(false)}
                          title="Settings"
                          className={`relative flex items-center justify-center w-10 h-10 mx-auto rounded-md text-xs font-semibold transition-all group ${isSettingsGroupActive ? navItemActiveClass : navItemInactiveClass}`}
                        >
                          <Icon
                            className={`w-4 h-4 transition-transform group-hover:scale-105 ${isSettingsGroupActive ? navIconActiveClass : navIconInactiveClass}`}
                          />
                          <span className="absolute -top-1 -right-1 px-1.5 py-0.2 min-w-4 text-[9px] font-semibold bg-emerald-600 text-white rounded-full flex items-center justify-center ring-2 ring-white">
                            12
                          </span>
                        </Link>
                      );
                    }

                    return (
                      <div key={item.href} className="space-y-0.5">
                        <Link
                          href="/admin/pricing"
                          onClick={() => setIsSettingsExpanded(true)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-[13px] font-semibold transition-all group ${isSettingsGroupActive ? (isSettingsSubActive ? navItemSubActiveClass : navItemActiveClass) : navItemInactiveClass}`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Icon
                              className={`w-4 h-4 transition-transform group-hover:scale-105 shrink-0 ${isSettingsGroupActive ? (isSettingsSubActive ? navIconSubActiveClass : navIconActiveClass) : navIconInactiveClass}`}
                            />
                            <span className="tracking-tight truncate">{item.label}</span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setIsSettingsExpanded((prev) => !prev);
                              }}
                              className="p-0.5 hover:opacity-80 transition-opacity cursor-pointer"
                            >
                              {isSettingsExpanded ? (
                                <ChevronDown
                                  className={`w-3.5 h-3.5 ${isSettingsGroupActive ? (isSettingsSubActive ? 'text-[#023526]' : 'text-[#c5a880]') : 'text-slate-600'
                                    }`}
                                />
                              ) : (
                                <ChevronRight
                                  className={`w-3.5 h-3.5 ${isSettingsGroupActive ? (isSettingsSubActive ? 'text-[#023526]' : 'text-[#c5a880]') : 'text-slate-600'
                                    }`}
                                />
                              )}
                            </span>
                          </div>
                        </Link>

                        {isSettingsExpanded && (
                          <div className="pl-2.5 py-0.5 space-y-0.5 border-l-2 border-slate-200 ml-5 my-1">
                            {settingsSubItems.map((sub) => {
                              const SubIcon = sub.icon;
                              const isSubActive = pathname === sub.href;
                              return (
                                <Link
                                  key={sub.href}
                                  href={sub.href}
                                  onClick={() => setMobileOpen(false)}
                                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs transition-all group ${isSubActive ? subItemActiveClass : subItemInactiveClass}`}
                                >
                                  <span className="flex items-center gap-2 truncate">
                                    <SubIcon
                                      className={`w-3.5 h-3.5 shrink-0 transition-colors ${isSubActive ? 'text-[#c5a880]' : 'text-slate-600 group-hover:text-slate-900'
                                        }`}
                                    />
                                    <span className="truncate">{sub.label}</span>
                                  </span>
                                  {sub.badge !== undefined && (
                                    <span
                                      className={`px-1.5 py-0.2 text-[9.5px] font-bold rounded shrink-0 ${isSubActive
                                        ? 'bg-[#c5a880] text-slate-950'
                                        : sub.badgeColor || 'bg-slate-200/80 text-slate-800 border border-slate-300/80'
                                        }`}
                                    >
                                      {sub.badge}
                                    </span>
                                  )}
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  }

                  // Collapsed Item View
                  if (isCollapsed) {
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        title={item.label}
                        className={`relative flex items-center justify-center w-10 h-10 mx-auto rounded-xl text-xs font-semibold transition-all group ${isActive ? navItemActiveClass : navItemInactiveClass}`}
                      >
                        <Icon
                          className={`w-4 h-4 transition-transform group-hover:scale-105 ${isActive ? navIconActiveClass : navIconInactiveClass}`}
                        />
                        {item.badge !== undefined && (
                          <span className="absolute -top-1 -right-1 px-1.5 py-0.2 min-w-4 text-[9px] font-semibold bg-orange-500 text-white rounded-full flex items-center justify-center ring-2 ring-white">
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    );
                  }

                  // Expanded Item View
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-[13px] font-semibold transition-all group ${isActive ? navItemActiveClass : navItemInactiveClass}`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-4 h-4 transition-transform group-hover:scale-105 shrink-0 ${isActive ? navIconActiveClass : navIconInactiveClass}`}
                        />
                        <span className="tracking-tight truncate">{item.label}</span>
                      </div>
                      {item.badge !== undefined && (
                        <span
                          className={`px-1.5 py-0.5 text-[10px] font-semibold rounded-md shrink-0 ${isActive
                            ? 'bg-[#c5a880] text-slate-900 shadow-2xs'
                            : 'bg-orange-100 text-orange-900 border border-orange-200'
                            }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Footer System Status & Collapse Toggle */}
        <div className="p-2.5 border-t border-stone-200/70 bg-slate-50/50 text-xs">
          {!isCollapsed ? (
            <div className="flex items-center justify-between px-2 py-0.5">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-[11px] font-semibold text-slate-700">Portal Active</span>
              </div>
              <button
                onClick={toggleCollapse}
                className="hidden lg:flex items-center gap-1.5 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 rounded-lg transition-colors cursor-pointer"
                title="Collapse Sidebar"
              >
                <PanelLeftClose className="w-3.5 h-3.5" />
                <span>Collapse</span>
              </button>
            </div>
          ) : (
            <button
              onClick={toggleCollapse}
              className="w-full flex items-center justify-center p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 rounded-lg transition-colors cursor-pointer"
              title="Open / Expand Sidebar"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          )}
        </div>
      </aside>
    </>
  );
}

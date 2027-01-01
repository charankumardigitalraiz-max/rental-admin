'use client';

import React, { useEffect, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { io, Socket } from 'socket.io-client';
import Sidebar from '@/components/admin/layout/Sidebar';
import Header from '@/components/admin/layout/Header';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { getOrGenerateFcmToken, syncFcmTokenToBackend } from '@/lib/fcm-client';
import { Loader2 } from 'lucide-react';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const currentDeviceIdRef = useRef<string | null>(null);

  const isLoginPage = pathname === '/admin/login';

  useEffect(() => {
    if (!isLoading && !isAuthenticated && !isLoginPage) {
      router.replace('/admin/login');
    }
  }, [isAuthenticated, isLoading, isLoginPage, router]);

  // Periodically verify that this device session has not been revoked/kicked out
  useEffect(() => {
    if (!isAuthenticated || isLoginPage) return;

    let cancelled = false;
    const checkSession = async () => {
      try {
        const res = await fetch('/api/admin/auth/session', { cache: 'no-store', credentials: 'include' });
        if (res.status === 401 && !cancelled) {
          await logout();
          router.replace('/admin/login');
          return;
        }
        const json = await res.json().catch(() => null);
        if (json?.deviceId) {
          currentDeviceIdRef.current = json.deviceId;
        }
      } catch {
        // Ignore transient network errors
      }
    };

    checkSession();
    const interval = setInterval(checkSession, 30000);

    // Ensure active admin browser always keeps a fresh FCM token registered in DB
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted' &&
      user?.email
    ) {
      getOrGenerateFcmToken()
        .then((token) => {
          if (token && user?.email) {
            syncFcmTokenToBackend(token, user.email).catch(() => {});
          }
        })
        .catch(() => {});
    }

    // Real-time Socket.IO listener for instant auto-logout and live booking alerts
    const socket: Socket = io({ path: '/socket.io', transports: ['websocket', 'polling'] });
    socket.on('admin:device_revoked', async (payload: { adminId?: string; deviceIds?: string[]; reason?: string }) => {
      const myDeviceId = currentDeviceIdRef.current;
      if (myDeviceId && Array.isArray(payload?.deviceIds) && payload.deviceIds.includes(myDeviceId)) {
        toast.warning('Session Ended', payload.reason || 'You have been logged out from this device.');
        await logout();
        router.replace('/admin/login');
      }
    });

    const showNativeBookingNotification = async (payload: {
      bookingId?: string;
      serviceType?: string;
      tripType?: string;
      pickupLocation?: { address?: string };
    }) => {
      if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') {
        return;
      }
      const code = payload?.bookingId || 'New';
      const svc = payload?.serviceType ? payload.serviceType.toUpperCase() : 'DRIVER';
      const pickup = payload?.pickupLocation?.address ? ` · ${payload.pickupLocation.address}` : '';
      const title = `New Booking #${code}`;
      const options: NotificationOptions = {
        body: `${svc} booking received${pickup}`,
        icon: '/logo.png',
        badge: '/logo.png',
        tag: `booking-${code}`,
        data: { url: '/admin/driver-bookings', bookingId: code },
      };

      try {
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.ready;
          await reg.showNotification(title, options);
          return;
        }
      } catch {
        // Fallback to window Notification API
      }

      try {
        new Notification(title, options);
      } catch {
        // Ignore if browser blocks Notification constructor
      }
    };

    socket.on('admin:new_booking', showNativeBookingNotification);

    return () => {
      cancelled = true;
      clearInterval(interval);
      socket.disconnect();
    };
  }, [isAuthenticated, isLoginPage, pathname, logout, router, toast, user?.email]);

  // For login page, render full screen without sidebar/header wrapper
  if (isLoginPage) {
    return <>{children}</>;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f3f4f6] flex flex-col items-center justify-center p-4">
        <Loader2 className="w-8 h-8 text-[#023526] animate-spin mb-3" />
        <p className="text-xs text-[#6b7280] font-medium tracking-wide">Checking security authorization...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#f3f4f6] flex flex-col items-center justify-center p-4">
        <Loader2 className="w-8 h-8 text-[#023526] animate-spin mb-3" />
        <p className="text-xs text-[#6b7280] font-medium tracking-wide">Redirecting to administrator login...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#f3f4f6] text-[#111827]">
      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Right Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <Header />
        <main className="flex-1 min-w-0 p-4 sm:p-6 overflow-y-auto bg-[#f3f4f6]">{children}</main>
      </div>
    </div>
  );
}

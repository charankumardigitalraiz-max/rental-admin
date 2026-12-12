'use client';

import React, { useEffect, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { io, Socket } from 'socket.io-client';
import Sidebar from '@/components/admin/layout/Sidebar';
import Header from '@/components/admin/layout/Header';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Loader2 } from 'lucide-react';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, logout } = useAuth();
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

    // Real-time Socket.IO listener for instant auto-logout without refresh
    const socket: Socket = io({ path: '/socket.io', transports: ['websocket', 'polling'] });
    socket.on('admin:device_revoked', async (payload: { adminId?: string; deviceIds?: string[]; reason?: string }) => {
      const myDeviceId = currentDeviceIdRef.current;
      if (myDeviceId && Array.isArray(payload?.deviceIds) && payload.deviceIds.includes(myDeviceId)) {
        toast.warning('Session Ended', payload.reason || 'You have been logged out from this device.');
        await logout();
        router.replace('/admin/login');
      }
    });

    return () => {
      cancelled = true;
      clearInterval(interval);
      socket.disconnect();
    };
  }, [isAuthenticated, isLoginPage, pathname, logout, router, toast]);

  // For login page, render full screen without sidebar/header wrapper
  if (isLoginPage) {
    return <>{children}</>;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <Loader2 className="w-8 h-8 text-[#023526] animate-spin mb-3" />
        <p className="text-xs text-slate-600 font-medium tracking-wide">Checking security authorization...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <Loader2 className="w-8 h-8 text-[#023526] animate-spin mb-3" />
        <p className="text-xs text-slate-600 font-medium tracking-wide">Redirecting to administrator login...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-100 text-slate-900">
      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Right Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <Header />
        <main className="flex-1 p-6 overflow-y-auto bg-gray-100">{children}</main>
      </div>
    </div>
  );
}

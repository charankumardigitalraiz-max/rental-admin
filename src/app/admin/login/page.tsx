'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/useAuthStore';
import { useToast } from '@/context/ToastContext';
import { getOrGenerateFcmToken, syncFcmTokenToBackend } from '@/lib/fcm-client';
import { Crown, Lock, Mail, Eye, EyeOff, KeyRound, ArrowRight, Loader2, ShieldCheck, Bell, BellOff, MonitorSmartphone, LogOut } from 'lucide-react';

export default function AdminLoginPage() {
  const router = useRouter();
  const { isAuthenticated, login, isLoading, isSubmitting, error } = useAuthStore();
  const { toast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState('');
  const [notificationPermission, setNotificationPermission] = useState<string>('default');
  const [isSecureOrigin, setIsSecureOrigin] = useState<boolean>(true);
  const [firebaseConfigured, setFirebaseConfigured] = useState<boolean | null>(null);
  const [checkingNotifications, setCheckingNotifications] = useState(false);
  const [deviceLimitModalOpen, setDeviceLimitModalOpen] = useState(false);
  const [activeDevicesList, setActiveDevicesList] = useState<any[]>([]);
  const [revokingDeviceId, setRevokingDeviceId] = useState<string | null>(null);
  const [pendingFcmToken, setPendingFcmToken] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace('/admin/dashboard');
    }
    if (typeof window !== 'undefined') {
      setIsSecureOrigin(window.isSecureContext);
      if ('Notification' in window) {
        setNotificationPermission(Notification.permission);
      } else {
        setNotificationPermission('unsupported');
      }
    }

    fetch('/api/admin/notifications/status', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && data?.firebase) {
          setFirebaseConfigured(Boolean(data.firebase.configured));
        } else {
          setFirebaseConfigured(false);
        }
      })
      .catch(() => setFirebaseConfigured(false));
  }, [isAuthenticated, isLoading, router]);

  const handleRequestNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    setCheckingNotifications(true);
    try {
      const token = await getOrGenerateFcmToken();
      const updatedPerm = Notification.permission;
      setNotificationPermission(updatedPerm);
      if (token && updatedPerm === 'granted') {
        setPendingFcmToken(token);
        toast.success('Notifications Enabled', 'Real-time dispatch alerts are now active.');
      } else if (updatedPerm === 'denied') {
        toast.warning(
          'Notifications Blocked',
          'Please allow notifications from your browser site settings.'
        );
      }
    } finally {
      setCheckingNotifications(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');

    if (!email.trim() || !password.trim()) {
      setLocalError('Please enter both email address and password.');
      return;
    }

    // Generate FCM token on login click and send to backend
    let fcmToken: string | undefined;
    try {
      const token = await getOrGenerateFcmToken();
      if (token) {
        fcmToken = token;
      } else if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'denied') {
        toast.warning(
          'Notifications Blocked',
          'Notifications are blocked in your browser. Click the site settings icon in the address bar and choose Allow.'
        );
      }
    } catch (tokenErr) {
      console.warn('FCM token generation notice:', tokenErr);
    }

    setPendingFcmToken(fcmToken);
    const success = await login(email, password, fcmToken);
    if (success) {
      // Verify session is active before navigating to dashboard
      try {
        const sessRes = await fetch('/api/admin/auth/session', {
          cache: 'no-store',
          credentials: 'include',
        });
        if (!sessRes.ok) {
          await useAuthStore.getState().logout();
          toast.error('Session Verification Failed', 'Please try logging in again.');
          return;
        }
      } catch {
        // Proceed if network check itself failed transiently
      }

      if (fcmToken) {
        syncFcmTokenToBackend(fcmToken, email).catch(() => { });
      }
      toast.success('Welcome Back!', 'Logged into Admin Management Portal.');
      router.replace('/admin/dashboard');
    } else {
      const latestError = useAuthStore.getState().error || '';
      if (latestError.toLowerCase().includes('device limit reached')) {
        toast.warning('Device Limit Reached', latestError);
        try {
          const devRes = await fetch('/api/admin/auth/revoke-device', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
          });
          const devJson = await devRes.json();
          if (devJson.success) {
            setActiveDevicesList(devJson.activeDevices || []);
            setDeviceLimitModalOpen(true);
          }
        } catch {
          // fallback to standard error banner
        }
      } else if (latestError) {
        toast.error('Login Failed', latestError);
      }
    }
  };

  const handleRevokeAndContinue = async (deviceId?: string, revokeAll = false) => {
    setRevokingDeviceId(revokeAll ? 'ALL' : deviceId || null);
    try {
      const res = await fetch('/api/admin/auth/revoke-device', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, deviceId, revokeAll }),
      });
      const json = await res.json();
      if (json.success) {
        setActiveDevicesList(json.activeDevices || []);
        // Retry login immediately now that a device slot is freed
        const retrySuccess = await login(email, password, pendingFcmToken);
        if (retrySuccess) {
          setDeviceLimitModalOpen(false);
          if (pendingFcmToken) {
            syncFcmTokenToBackend(pendingFcmToken, email).catch(() => {});
          }
          toast.success('Welcome Back!', 'Device logged out. Redirecting to dashboard...');
          router.replace('/admin/dashboard');
        }
      } else {
        toast.error('Error', json.error || 'Failed to log out device');
      }
    } catch (err: any) {
      toast.error('Error', err?.message || 'Failed to log out device');
    } finally {
      setRevokingDeviceId(null);
    }
  };

  const activeErrorMessage = localError || error;

  if (isLoading || isAuthenticated) {
    return (
      <div className="min-h-screen bg-stone-100 flex flex-col items-center justify-center p-4">
        <Loader2 className="w-8 h-8 text-[#023526] animate-spin mb-3" />
        <p className="text-xs text-slate-600 font-medium tracking-wide">Verifying administrator session...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-white overflow-hidden font-sans">

      {/* ========================================================================= */}
      {/* LEFT COLUMN (~70% WIDTH): IMMERSIVE VIDEO & BRAND SHOWCASE                */}
      {/* ========================================================================= */}
      <div className="w-full lg:w-[70%] relative bg-slate-950 flex flex-col justify-between p-6 sm:p-8 lg:p-12 xl:p-14 text-white overflow-hidden min-h-[380px] lg:min-h-screen">
        {/* Background Video Player / Image (100% Bright, Crisp, No Blur, Full Color) */}
        <video
          autoPlay
          loop
          muted
          playsInline
          poster="/professional_chauffeur_driver.png"
          className="absolute inset-0 w-full h-full object-cover"
        >
          <source src="/login-video.mp4" type="video/mp4" />
        </video>

        {/* Minimal Bottom Shadow Only for Clean Text Contrast - Zero Blur/Fog on Image */}
        <div className="absolute bottom-0 inset-x-0 h-64 bg-gradient-to-t from-black/85 via-black/35 to-transparent pointer-events-none" />
        <div className="absolute top-0 inset-x-0 h-24 bg-gradient-to-b from-black/50 to-transparent pointer-events-none" />

        {/* Top Left Branding Overlay */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center">
            <img src="/logo.png" alt="DRIVONIX" className="h-14 sm:h-16 md:h-20 w-auto object-contain drop-shadow-lg" />
          </div>

          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-normal text-[#c5a880] bg-slate-950/85 border border-[#c5a880]/40 rounded-full shadow-md">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Live Fleet Hub
          </span>
        </div>

        {/* Bottom Left Content / Hero Statement */}
        <div className="relative z-10 space-y-3 pt-12 sm:pt-20 lg:pt-28 max-w-2xl">
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[#c5a880] tracking-widest uppercase flex items-center gap-2">
              <span className="w-5 h-0.5 bg-[#c5a880]" />
              Premier Mobility & Logistics
            </span>
            <h2 className="text-xl sm:text-2xl lg:text-3xl xl:text-4xl font-normal text-white tracking-tight leading-snug drop-shadow-md">
              On-Demand Chauffeurs & Luxury Valet Operations
            </h2>
            <p className="text-slate-100 text-xs sm:text-sm font-normal max-w-xl leading-relaxed drop-shadow-sm">
              Centralized command center for real-time driver dispatch, live biometric face authentication, event valet staff management, and fleet telematics.
            </p>
          </div>

          {/* Feature Pills */}
          <div className="flex flex-wrap gap-2 pt-1">
            <span className="px-3 py-1 text-[11px] font-normal rounded-lg bg-black/60 border border-white/20 text-white shadow-sm">
              Driver On-Demand
            </span>
            <span className="px-3 py-1 text-[11px] font-normal rounded-lg bg-black/60 border border-white/20 text-white shadow-sm">
              Event Valet Staff
            </span>
            <span className="px-3 py-1 text-[11px] font-normal rounded-lg bg-black/60 border border-white/20 text-white shadow-sm">
              Biometric Duty Check
            </span>
            <span className="px-3 py-1 text-[11px] font-normal rounded-lg bg-black/60 border border-white/20 text-white shadow-sm">
              Permanent Drivers
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* RIGHT COLUMN (~30% WIDTH): FOCUSED LOGIN FORM                             */}
      {/* ========================================================================= */}
      <div className="w-full lg:w-[32%] xl:w-[28%] min-w-[360px] xl:min-w-[420px] lg:shrink-0 p-6 sm:p-8 lg:p-10 xl:p-12 flex flex-col justify-between bg-white border-t lg:border-t-0 lg:border-l border-slate-200/90 shadow-2xl relative z-20 overflow-y-auto">

        {/* Form Container Centered Vertically */}
        <div className="my-auto py-4 sm:py-6 w-full max-w-sm mx-auto space-y-6">

          {/* Merged Brand Header (Logo + Column of Title & Subtitle in a Row) */}
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center shrink-0">
              <img src="/logo.png" alt="DRIVONIX" className="w-full h-full object-contain" />
            </div>
            <div className="space-y-1">
              <span className="font-bold text-xl sm:text-xl tracking-wider uppercase text-slate-900 block leading-tight">
                DRIVONIX
              </span>
              <p className="text-xs text-slate-500 font-medium leading-relaxed">
                Enter your credentials to access the operations portal.
              </p>
            </div>
          </div>

          {/* Firebase & Browser Notification Status */}
          {firebaseConfigured === false && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2.5">
              <BellOff className="w-4 h-4 text-rose-600 shrink-0" />
              <span>Firebase Push is not configured on the server.</span>
            </div>
          )}

          {notificationPermission === 'granted' && (
            <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50/80 border border-emerald-200/90 text-emerald-900 text-xs flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span className="font-medium text-[11px]">
                  {firebaseConfigured === true
                    ? 'Firebase Push & Browser Alerts Active'
                    : 'Browser Notifications Enabled'}
                </span>
              </div>
              <span className="size-2 rounded-full bg-emerald-500 shrink-0" />
            </div>
          )}

          {notificationPermission === 'default' && (
            <div className="p-3.5 rounded-xl bg-stone-50 border border-[#c5a880]/50 text-slate-800 text-xs flex items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-start gap-2.5">
                <Bell className="w-4 h-4 text-[#9c7f56] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[11px] text-slate-900">Enable Push Notifications</p>
                  <p className="text-[11px] text-slate-600 leading-snug">
                    Allow alerts for new bookings &amp; dispatch updates.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleRequestNotifications}
                disabled={checkingNotifications}
                className="shrink-0 px-3 py-1.5 rounded-lg bg-[#023526] hover:bg-[#034432] text-[#e3cca8] font-semibold text-[11px] transition-colors cursor-pointer disabled:opacity-60"
              >
                {checkingNotifications ? 'Checking...' : 'Allow'}
              </button>
            </div>
          )}

          {!isSecureOrigin && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
              <p className="font-semibold text-[11px] text-amber-950">Insecure Origin (HTTP)</p>
              <p className="text-[11px] text-amber-800 leading-snug">
                Browser push notifications only work on <span className="font-mono font-semibold">localhost</span> or <span className="font-mono font-semibold">HTTPS</span>. Open this page on <span className="font-mono">http://localhost:3000/admin/login</span> to allow notifications.
              </p>
            </div>
          )}

          {isSecureOrigin && notificationPermission === 'denied' && (
            <div className="p-3.5 rounded-xl bg-amber-50/90 border border-amber-200 text-amber-900 text-xs flex items-start justify-between gap-3 shadow-2xs">
              <div className="flex items-start gap-2.5">
                <BellOff className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="font-medium text-[11px] text-amber-950 tracking-wide">Notifications Blocked by Browser</p>
                  <p className="text-[11px] text-amber-800 leading-snug">
                    Browsers hide the popup once blocked. Click the site icon left of the URL bar, set <span className="font-medium text-amber-950">Notifications → Allow</span>, then click Re-check.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleRequestNotifications}
                disabled={checkingNotifications}
                className="shrink-0 px-2.5 py-1.5 rounded-lg bg-amber-900 hover:bg-amber-950 text-white font-semibold text-[11px] transition-colors cursor-pointer disabled:opacity-60"
              >
                {checkingNotifications ? 'Checking...' : 'Re-check'}
              </button>
            </div>
          )}

          {/* Error Alert */}
          {activeErrorMessage && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200/90 text-rose-700 text-xs font-medium flex items-center gap-2.5 shadow-2xs">
              <Lock className="w-4 h-4 text-rose-500 shrink-0" />
              <span>{activeErrorMessage}</span>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4">

            {/* Email Field */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">
                Email address
              </label>
              <div className="relative group">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 group-focus-within:text-[#023526] transition-colors" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@drivepulse.com"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50/70 border border-slate-200 hover:border-slate-300 rounded-xl text-slate-900 text-xs sm:text-sm font-normal focus:outline-none focus:bg-white focus:border-[#023526] focus:ring-3 focus:ring-[#023526]/10 transition-all placeholder:text-slate-400 shadow-2xs"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">
                Password
              </label>
              <div className="relative group">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 group-focus-within:text-[#023526] transition-colors" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-11 py-2.5 bg-slate-50/70 border border-slate-200 hover:border-slate-300 rounded-xl text-slate-900 text-xs sm:text-sm font-normal focus:outline-none focus:bg-white focus:border-[#023526] focus:ring-3 focus:ring-[#023526]/10 transition-all placeholder:text-slate-400 shadow-2xs"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Device & Help Link */}
            <div className="flex items-center justify-between text-xs pt-0.5">
              <label className="flex items-center gap-2 cursor-pointer select-none text-slate-600 font-normal">
                <input
                  type="checkbox"
                  className="w-4 h-4 rounded border-slate-300 text-[#023526] focus:ring-[#023526]/20 cursor-pointer accent-[#023526]"
                  defaultChecked
                />
                <span className="text-[11px]">Remember device</span>
              </label>
              <button
                type="button"
                onClick={() => toast.info('Super Admin Support', 'Contact platform owner to reset or recover your master credentials.')}
                className="text-[11px] font-normal text-slate-500 hover:text-slate-800 hover:underline cursor-pointer"
              >
                Need help?
              </button>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 bg-gradient-to-r from-emerald-950 via-[#023526] to-emerald-950 hover:from-emerald-900 hover:to-emerald-900 text-white font-medium text-xs sm:text-sm rounded-xl border border-[#c5a880]/40 shadow-md shadow-emerald-950/20 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.99] disabled:opacity-50 mt-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#c5a880]" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <>
                  <span>Sign In to Dashboard</span>
                  <ArrowRight className="w-4 h-4 text-[#c5a880]" />
                </>
              )}
            </button>
          </form>

        </div>

        {/* Card Footer: System Info & Copyright */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
          <div className="flex items-center gap-1.5 text-slate-500">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-normal text-slate-600">DrivePulse & Valet Hub</span>
          </div>
          <p className="text-[10px] text-slate-400 font-normal">© 2026 DRIVONIX</p>
        </div>

      </div>

      {/* Pre-Dashboard Device Limit Modal */}
      {deviceLimitModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-50 text-amber-600 border border-amber-200">
                  <MonitorSmartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Device Limit Reached</h3>
                  <p className="text-[11px] text-slate-500">
                    Log out an active device below to continue to the dashboard.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {activeDevicesList.map((dev: any, idx: number) => (
                <div
                  key={dev.deviceId || idx}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-800 truncate">
                      {dev.deviceName || 'Unknown Device'}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      IP: {dev.ipAddress || 'Unknown'} •{' '}
                      {dev.lastActiveAt
                        ? new Date(dev.lastActiveAt).toLocaleString()
                        : 'Active'}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={revokingDeviceId === dev.deviceId}
                    onClick={() => handleRevokeAndContinue(dev.deviceId)}
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold rounded-lg transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1 shrink-0"
                  >
                    <LogOut className="w-3 h-3" />
                    {revokingDeviceId === dev.deviceId ? 'Logging out...' : 'Log Out'}
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeviceLimitModalOpen(false)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              {activeDevicesList.length > 1 && (
                <button
                  type="button"
                  disabled={revokingDeviceId === 'ALL'}
                  onClick={() => handleRevokeAndContinue(undefined, true)}
                  className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                >
                  {revokingDeviceId === 'ALL' ? 'Logging out...' : 'Log Out All Devices'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

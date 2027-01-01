'use client';

import React, { useState, useRef } from 'react';
import { useRentalStore } from '@/store/useRentalStore';
import { useToast } from '@/context/ToastContext';
import Modal from '@/components/ui/Modal';
import { SmartAvatar } from '@/components/ui/SmartAvatar';
import {
  User,
  Mail,
  Phone,
  ShieldCheck,
  Lock,
  Camera,
  Save,
  KeyRound,
  Clock,
  CheckCircle2,
  BadgeCheck,
  Activity,
  Upload,
  Image as ImageIcon,
  X,
  Check,
} from 'lucide-react';

export default function ProfileView() {
  const { adminUsers, updateAdminUser } = useRentalStore();
  const { toast } = useToast();

  const currentAdmin = adminUsers[0] || {
    id: 'admin-1',
    name: 'Rajesh K. Varma',
    email: 'rajesh.admin@drivervalet.com',
    phone: '+91 98000 11111',
    avatar: '',
    role: 'Super Admin',
    lastLogin: '2026-09-16 12:45',
    status: 'Active',
  };

  const [activeTab, setActiveTab] = useState<'info' | 'security' | 'permissions' | 'activity'>('info');

  const [profileData, setProfileData] = useState({
    name: currentAdmin.name,
    email: currentAdmin.email,
    phone: currentAdmin.phone,
    role: currentAdmin.role,
    department: 'Central Operations & Fleet Control',
    employeeId: 'EMP-DV-001',
    location: 'Bangalore Headquarters',
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  // Photo Upload Modal States
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [tempPhotoUrl, setTempPhotoUrl] = useState(currentAdmin.avatar);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const presetAvatars = [
    'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=300&q=80',
    'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80',
    'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=300&q=80',
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80',
  ];

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        if (uploadEvent.target?.result) {
          setTempPhotoUrl(uploadEvent.target.result as string);
          toast.success('Image Loaded', 'Selected picture is ready to apply.');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleApplyPhoto = () => {
    if (!tempPhotoUrl) {
      toast.warning('No Image Selected', 'Please select or upload an avatar image.');
      return;
    }
    updateAdminUser(currentAdmin.id, { avatar: tempPhotoUrl });
    toast.success('Profile Photo Updated', 'Your admin avatar picture has been updated.');
    setIsPhotoModalOpen(false);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateAdminUser(currentAdmin.id, {
      name: profileData.name,
      email: profileData.email,
      phone: profileData.phone,
    });
    toast.success('Profile Updated Successfully', 'Your admin personal details have been saved.');
  };

  const handleSavePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordData.currentPassword) {
      toast.error('Current Password Required', 'Please enter your existing password.');
      return;
    }
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error('Passwords Do Not Match', 'New password and confirmation must match.');
      return;
    }
    if (passwordData.newPassword.length < 6) {
      toast.warning('Weak Password', 'New password must be at least 6 characters.');
      return;
    }

    toast.success('Security Credentials Saved', 'Your account password has been changed.');
    setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
  };

  const recentActivities = [
    {
      id: 1,
      action: 'Approved Driver Vikram Singh',
      category: 'Driver Onboarding',
      time: '10 mins ago',
      icon: CheckCircle2,
      iconColor: 'text-[#059669] bg-[#10b981]/10',
    },
    {
      id: 2,
      action: 'Updated Outstation Driver Hourly Rate to ₹220/hr',
      category: 'System Pricing Config',
      time: '1 hour ago',
      icon: Save,
      iconColor: 'text-[#023526] bg-[#023526]/10',
    },
    {
      id: 3,
      action: 'Configured Executive Outstation Subscription Pass',
      category: 'Pass Plans',
      time: '3 hours ago',
      icon: BadgeCheck,
      iconColor: 'text-[#d97706] bg-[#f59e0b]/10',
    },
    {
      id: 4,
      action: 'Assigned Valet Staff to Taj West End Summit',
      category: 'Valet Dispatch',
      time: 'Yesterday at 17:30',
      icon: ShieldCheck,
      iconColor: 'text-[#2563eb] bg-[#3b82f6]/10',
    },
  ];

  const inputClass =
    'w-full h-10 px-3.5 text-sm bg-white border border-[#e5e7eb] rounded-lg text-[#111827] placeholder:text-[#9ca3af] focus:outline-none focus:border-[#023526] focus:ring-2 focus:ring-[#023526]/10 transition-colors';
  const labelClass = 'block text-xs font-medium text-[#374151] mb-1.5';

  return (
    <div className="pb-12">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Column: Profile Summary Card */}
        <div className="card-white p-6 lg:col-span-1">
          <div className="flex flex-col items-center text-center">
            <SmartAvatar
              name={currentAdmin.name}
              src={currentAdmin.avatar}
              gradient="emerald"
              size="md"
              className="h-20 w-20 text-xl"
            />
            <h1 className="mt-4 text-lg font-medium text-[#111827]">
              {currentAdmin.name}
            </h1>
            <p className="mt-0.5 text-xs text-[#6b7280]">{profileData.department}</p>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center rounded-full bg-[#023526]/10 px-2.5 py-0.5 text-xs font-medium text-[#023526]">
                {currentAdmin.role}
              </span>
              <span className="inline-flex items-center rounded-full bg-[#10b981]/10 px-2.5 py-0.5 text-xs font-medium text-[#059669]">
                Active
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                setTempPhotoUrl(currentAdmin.avatar);
                setIsPhotoModalOpen(true);
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white px-3.5 py-2 text-xs font-medium text-[#374151] hover:bg-[#f3f4f6] transition-colors cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-[#6b7280]" />
              <span>Change Photo</span>
            </button>
          </div>

          <div className="mt-6 pt-5 border-t border-[#e5e7eb] space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#6b7280] shrink-0">Email</span>
              <span className="text-xs font-medium text-[#111827] truncate">{currentAdmin.email}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#6b7280] shrink-0">Phone</span>
              <span className="text-xs font-medium text-[#111827] truncate">{currentAdmin.phone}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#6b7280] shrink-0">Employee ID</span>
              <span className="text-xs font-medium text-[#111827] truncate">{profileData.employeeId}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#6b7280] shrink-0">Location</span>
              <span className="text-xs font-medium text-[#111827] truncate">{profileData.location}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#6b7280] shrink-0">Last Login</span>
              <span className="text-xs font-medium text-[#111827] truncate">{currentAdmin.lastLogin}</span>
            </div>
          </div>
        </div>

        {/* Right Column: Tabs Card + Active Content Card */}
        <div className="lg:col-span-2 space-y-4">
          {/* Tabs Card */}
          <div className="card-white p-1.5 flex items-center gap-1 overflow-x-auto">
            {[
              { key: 'info' as const, label: 'Personal Information', icon: User },
              { key: 'security' as const, label: 'Password & Security', icon: Lock },
              { key: 'permissions' as const, label: 'Role & Module Access', icon: ShieldCheck },
              { key: 'activity' as const, label: 'Audit Activity Logs', icon: Activity },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-[#023526] text-white'
                      : 'text-[#6b7280] hover:text-[#111827] hover:bg-[#f3f4f6]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB 1: Personal Information */}
          {activeTab === 'info' && (
            <div className="card-white overflow-hidden">
              <div className="px-6 py-4 border-b border-[#e5e7eb]">
                <h2 className="text-base font-semibold text-[#111827]">Personal Profile & Work Info</h2>
                <p className="text-xs text-[#6b7280] mt-0.5">
                  Update your contact details, department, and primary location information.
                </p>
              </div>

          <form onSubmit={handleSaveProfile}>
            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className={labelClass}>Full Name</label>
                <input
                  type="text"
                  required
                  value={profileData.name}
                  onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Work Email Address</label>
                <input
                  type="email"
                  required
                  value={profileData.email}
                  onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Phone Contact</label>
                <input
                  type="text"
                  required
                  value={profileData.phone}
                  onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Assigned Role</label>
                <input
                  type="text"
                  disabled
                  value={profileData.role}
                  className="w-full h-10 px-3.5 text-sm bg-[#f3f4f6] border border-[#e5e7eb] rounded-lg text-[#6b7280] cursor-not-allowed"
                />
              </div>

              <div>
                <label className={labelClass}>Department</label>
                <input
                  type="text"
                  value={profileData.department}
                  onChange={(e) => setProfileData({ ...profileData, department: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Office / Base Location</label>
                <input
                  type="text"
                  value={profileData.location}
                  onChange={(e) => setProfileData({ ...profileData, location: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[#e5e7eb] flex justify-end bg-white">
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#023526] hover:bg-[#034834] text-white font-medium rounded-lg text-sm transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Save Profile Details</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 2: Password & Security */}
      {activeTab === 'security' && (
        <div className="card-white overflow-hidden">
          <div className="px-6 py-4 border-b border-[#e5e7eb]">
            <h2 className="text-base font-semibold text-[#111827] flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#023526]" />
              <span>Change Admin Password</span>
            </h2>
            <p className="text-xs text-[#6b7280] mt-0.5">
              Ensure your account is using a strong, unique password.
            </p>
          </div>

          <form onSubmit={handleSavePassword}>
            <div className="p-6 space-y-4 max-w-lg">
              <div>
                <label className={labelClass}>Current Password</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={passwordData.currentPassword}
                  onChange={(e) =>
                    setPasswordData({ ...passwordData, currentPassword: e.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>New Password</label>
                <input
                  type="password"
                  placeholder="Minimum 6 characters"
                  value={passwordData.newPassword}
                  onChange={(e) =>
                    setPasswordData({ ...passwordData, newPassword: e.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Confirm New Password</label>
                <input
                  type="password"
                  placeholder="Re-enter new password"
                  value={passwordData.confirmPassword}
                  onChange={(e) =>
                    setPasswordData({ ...passwordData, confirmPassword: e.target.value })
                  }
                  className={inputClass}
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[#e5e7eb] flex justify-end bg-white">
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#023526] hover:bg-[#034834] text-white font-medium rounded-lg text-sm transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                <span>Update Password</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: Role & Module Privileges */}
      {activeTab === 'permissions' && (
        <div className="card-white overflow-hidden">
          <div className="px-6 py-4 border-b border-[#e5e7eb] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#111827]">
                Super Admin Module Privileges
              </h2>
              <p className="text-xs text-[#6b7280] mt-0.5">
                Active permissions granted to your profile account.
              </p>
            </div>
            <span className="inline-flex items-center rounded-full bg-[#10b981]/10 px-3 py-1 text-xs font-medium text-[#059669]">
              Full System Access
            </span>
          </div>

          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                title: 'Driver Onboarding & Verification',
                desc: 'Approve licenses, verify documents, suspend or activate driver duty',
              },
              {
                title: 'Valet Event & Staff Dispatch',
                desc: 'Assign staff to events, set hourly rates, manage valet rosters',
              },
              {
                title: 'Subscription Plans & Pass Rules',
                desc: 'Create pass plans, pricing, local/outstation trip eligibility',
              },
              {
                title: 'Platform Pricing & Charges',
                desc: 'Modify local, outstation, and valet hourly rates, tax % & window',
              },
              {
                title: 'Staff & Team Access Control',
                desc: 'Add staff members, edit permissions, manage admin roles',
              },
              {
                title: 'Financial Audit & Revenue',
                desc: 'View subscription revenue, payment logs, and processed refunds',
              },
            ].map((perm, idx) => (
              <div key={idx} className="p-4 border border-[#e5e7eb] rounded-xl space-y-1.5">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#10b981] shrink-0" />
                  <h4 className="font-medium text-[#111827] text-sm">{perm.title}</h4>
                </div>
                <p className="text-xs text-[#6b7280] leading-relaxed pl-6">{perm.desc}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: Activity Logs */}
      {activeTab === 'activity' && (
        <div className="card-white overflow-hidden">
          <div className="px-6 py-4 border-b border-[#e5e7eb]">
            <h2 className="text-base font-semibold text-[#111827]">Admin Audit Activity Trail</h2>
            <p className="text-xs text-[#6b7280] mt-0.5">
              Chronological log of administrative actions performed by your account.
            </p>
          </div>

          <div className="divide-y divide-[#f3f4f6]">
            {recentActivities.map((act) => {
              const Icon = act.icon;
              return (
                <div
                  key={act.id}
                  className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-[#f9fafb] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg ${act.iconColor} flex items-center justify-center shrink-0`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-medium text-[#111827] text-sm truncate">{act.action}</h4>
                      <span className="text-xs text-[#6b7280]">{act.category}</span>
                    </div>
                  </div>
                  <span className="text-xs text-[#6b7280] shrink-0">{act.time}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
        </div>
      </div>

      {/* Hidden Native File Input */}
      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        onChange={handleFileUpload}
        className="hidden"
      />

      {/* Profile Photo Upload & Selector Modal */}
      {isPhotoModalOpen && (
        <Modal
          isOpen={isPhotoModalOpen}
          onClose={() => setIsPhotoModalOpen(false)}
          title="Update Profile Picture"
          subtitle="Upload an image from your device or choose from preset avatars"
          icon={Camera}
          maxWidth="md"
        >
          <div className="space-y-5">
            <div className="text-center space-y-2">
              <span className="text-xs font-medium text-[#6b7280] block">
                Selected Photo Preview
              </span>
              <div className="inline-block">
                <SmartAvatar
                  name={currentAdmin.name}
                  src={tempPhotoUrl || currentAdmin.avatar}
                  gradient="emerald"
                  size="md"
                  className="h-24 w-24 text-2xl mx-auto"
                />
              </div>
            </div>

            <div className="p-4 bg-[#f9fafb] border border-dashed border-[#d1d5db] rounded-xl text-center space-y-2">
              <div className="w-10 h-10 rounded-full bg-[#023526]/10 text-[#023526] flex items-center justify-center mx-auto">
                <Upload className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-medium text-[#111827]">Upload Custom Image</h4>
                <p className="text-xs text-[#6b7280]">PNG, JPG, WEBP up to 5MB</p>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 bg-white hover:bg-[#f3f4f6] text-[#023526] border border-[#e5e7eb] rounded-lg text-xs font-medium transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ImageIcon className="w-4 h-4" />
                <span>Browse Image Files</span>
              </button>
            </div>

            <div className="space-y-2 pt-3 border-t border-[#e5e7eb]">
              <span className="text-xs font-medium text-[#374151] block">
                Or choose a preset avatar:
              </span>
              <div className="grid grid-cols-6 gap-2">
                {presetAvatars.map((url, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setTempPhotoUrl(url)}
                    className={`relative rounded-full overflow-hidden transition-all focus:outline-none ring-offset-2 cursor-pointer ${
                      tempPhotoUrl === url
                        ? 'ring-2 ring-[#023526] scale-105'
                        : 'opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={url}
                      alt={`Avatar ${idx + 1}`}
                      className="w-12 h-12 rounded-full object-cover"
                    />
                    {tempPhotoUrl === url && (
                      <div className="absolute inset-0 bg-[#023526]/45 flex items-center justify-center text-white">
                        <Check className="w-4 h-4" />
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-[#e5e7eb] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsPhotoModalOpen(false)}
                className="px-4 py-2 border border-[#e5e7eb] rounded-lg text-[#374151] font-medium text-xs hover:bg-[#f3f4f6] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </button>
              <button
                type="button"
                onClick={handleApplyPhoto}
                className="px-4 py-2 bg-[#023526] hover:bg-[#034834] text-white font-medium rounded-lg text-xs transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Apply Profile Picture</span>
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

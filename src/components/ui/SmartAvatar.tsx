'use client';

import React, { useState } from 'react';

const isDummyAvatarUrl = (url?: string) => {
  if (!url || !url.trim()) return true;
  const lower = url.toLowerCase();
  return (
    lower.includes('unsplash.com') ||
    lower.includes('randomuser.me') ||
    lower.includes('pravatar.cc') ||
    lower.includes('ui-avatars.com') ||
    lower.includes('dicebear.com') ||
    lower.includes('placeholder')
  );
};

export const getInitials = (name?: string, fallback = 'U') => {
  if (!name || !name.trim()) return fallback;
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
};

interface SmartAvatarProps {
  name?: string;
  src?: string;
  gradient?: 'sky' | 'indigo' | 'emerald' | 'purple';
  size?: 'sm' | 'md';
  fallback?: string;
  className?: string;
}

const GRADIENT_MAP = {
  sky: 'bg-gradient-to-br from-sky-500 to-blue-600',
  indigo: 'bg-gradient-to-br from-indigo-500 to-violet-600',
  emerald: 'bg-gradient-to-br from-emerald-500 to-teal-600',
  purple: 'bg-gradient-to-br from-purple-500 to-indigo-600',
};

export function SmartAvatar({
  name,
  src,
  gradient = 'sky',
  size = 'sm',
  fallback = 'U',
  className = '',
}: SmartAvatarProps) {
  const [failed, setFailed] = useState(false);
  const sizeClass = size === 'md' ? 'h-9 w-9 text-xs' : 'h-8 w-8 text-xs';

  if (failed || isDummyAvatarUrl(src)) {
    return (
      <div
        className={`flex ${sizeClass} shrink-0 items-center justify-center rounded-full font-semibold text-white ${GRADIENT_MAP[gradient]} ${className}`}
      >
        {getInitials(name, fallback)}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name || 'Avatar'}
      onError={() => setFailed(true)}
      className={`${sizeClass} shrink-0 rounded-full object-cover ring-1 ring-[#e5e7eb] ${className}`}
    />
  );
}

export default SmartAvatar;

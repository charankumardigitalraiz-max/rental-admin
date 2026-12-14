'use client';

import React from 'react';

interface PageLoaderProps {
  message?: string;
}

export default function PageLoader({ message = 'Preparing your experience...' }: PageLoaderProps) {
  return (
    <div className="flex min-h-[75vh] w-full flex-col items-center justify-center bg-[#faf8f5] p-6 select-none">
      <style>{`
        @keyframes drivonix-glide {
          0% { transform: translateX(-100%); }
          50% { transform: translateX(60%); }
          100% { transform: translateX(220%); }
        }
      `}</style>

      <div className="flex flex-col items-center text-center">
        {/* Clean Logo with Thin Single-Arc Emerald Spinner */}
        <div className="relative grid size-[76px] place-items-center">
          <span
            className="absolute inset-0 rounded-full border-[1.5px] border-stone-200 border-t-[#023526] animate-spin"
            style={{ animationDuration: '1s' }}
            aria-hidden
          />
          <img
            src="/logo.png"
            alt="DRIVONIX"
            className="size-12 rounded-full object-contain shadow-xs ring-1 ring-[#c5a880]/40 bg-white"
          />
        </div>

        {/* Minimal Wordmark */}
        <span className="mt-5 block text-sm font-semibold tracking-[0.3em] text-[#023526] uppercase">
          DRIVONIX
        </span>

        {/* Smooth Gliding Hairline Bar */}
        <div className="mt-3.5 h-[2px] w-36 overflow-hidden rounded-full bg-stone-200/80">
          <div
            className="h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-[#c5a880] to-[#023526]"
            style={{ animation: 'drivonix-glide 1.35s cubic-bezier(0.4, 0, 0.2, 1) infinite' }}
          />
        </div>

        <p className="mt-3 text-xs font-medium text-slate-500">{message}</p>
      </div>
    </div>
  );
}

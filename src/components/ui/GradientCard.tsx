'use client';

import React from 'react';
import Link from 'next/link';

export type GradientVariant =
  | 'primary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'purple'
  | 'pink'
  | 'ocean'
  | 'sunset';

interface GradientCardProps {
  title: string;
  value: string | number;
  subtext?: string;
  icon?: React.ReactNode;
  variant?: GradientVariant;
  href?: string;
  className?: string;
}

export function GradientCard({
  title,
  value,
  subtext,
  icon,
  variant = 'primary',
  href,
  className = '',
}: GradientCardProps) {
  const content = (
    <div
      className={`gradient-${variant} relative overflow-hidden rounded-xl p-5 text-white transition-transform duration-150 ${
        href ? 'hover:-translate-y-0.5 cursor-pointer' : ''
      } ${className}`}
    >
      <div className="pointer-events-none absolute -right-3 -top-3 h-20 w-20 rounded-full bg-white/10" />
      <div className="pointer-events-none absolute -bottom-4 -right-4 h-24 w-24 rounded-full bg-white/5" />

      <div className="relative">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-white/85 truncate">{title}</p>
          {icon && (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white/15">
              {icon}
            </div>
          )}
        </div>
        <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums">
          {typeof value === 'number' ? value.toLocaleString('en-IN') : value}
        </p>
        {subtext && (
          <p className="mt-1.5 text-xs text-white/75 truncate">{subtext}</p>
        )}
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block">
        {content}
      </Link>
    );
  }

  return content;
}

export default GradientCard;

'use client';

import React from 'react';
import Link from 'next/link';
import { TrendingUp, TrendingDown } from 'lucide-react';

export type MetricAccentColor =
  | 'emerald'
  | 'cyan'
  | 'purple'
  | 'amber'
  | 'indigo'
  | 'rose'
  | 'teal'
  | 'sky'
  | 'blue'
  | 'slate';

export interface MetricCardProps {
  id?: string;
  label: string;
  value: React.ReactNode;
  subtext?: string;
  subtextColor?: string;
  valueColor?: string;
  iconColor?: string;
  change?: string;
  isPositive?: boolean;
  badge?: string;
  icon?: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  accentColor?: MetricAccentColor;
  compact?: boolean;
  tinted?: boolean;
  active?: boolean;
  href?: string;
  className?: string;
  onClick?: () => void;
}

const colorMap: Record<
  MetricAccentColor,
  {
    card: string;
    tintedIcon: string;
    icon: string;
    badge: string;
    hoverBorder: string;
    hoverText: string;
    activeRing: string;
  }
> = {
  blue: {
    card: 'bg-blue-100 border-blue-300',
    tintedIcon: 'bg-blue-200/70 text-blue-800 border border-blue-300',
    icon: 'bg-blue-50 text-blue-700 border border-blue-200/70',
    badge: 'text-blue-700',
    hoverBorder: 'hover:border-blue-300',
    hoverText: 'group-hover:text-blue-700',
    activeRing: 'border-blue-400 ring-2 ring-blue-100',
  },
  indigo: {
    card: 'bg-indigo-100 border-indigo-300',
    tintedIcon: 'bg-indigo-200/70 text-indigo-800 border border-indigo-300',
    icon: 'bg-indigo-50 text-indigo-700 border border-indigo-200/70',
    badge: 'text-indigo-700',
    hoverBorder: 'hover:border-indigo-300',
    hoverText: 'group-hover:text-indigo-700',
    activeRing: 'border-indigo-400 ring-2 ring-indigo-100',
  },
  emerald: {
    card: 'bg-emerald-100 border-emerald-300',
    tintedIcon: 'bg-emerald-200/70 text-emerald-800 border border-emerald-300',
    icon: 'bg-emerald-50 text-emerald-700 border border-emerald-200/70',
    badge: 'text-emerald-700',
    hoverBorder: 'hover:border-emerald-300',
    hoverText: 'group-hover:text-emerald-700',
    activeRing: 'border-emerald-400 ring-2 ring-emerald-100',
  },
  teal: {
    card: 'bg-teal-100 border-teal-300',
    tintedIcon: 'bg-teal-200/70 text-teal-800 border border-teal-300',
    icon: 'bg-teal-50 text-teal-700 border border-teal-200/70',
    badge: 'text-teal-700',
    hoverBorder: 'hover:border-teal-300',
    hoverText: 'group-hover:text-teal-700',
    activeRing: 'border-teal-400 ring-2 ring-teal-100',
  },
  sky: {
    card: 'bg-sky-100 border-sky-300',
    tintedIcon: 'bg-sky-200/70 text-sky-800 border border-sky-300',
    icon: 'bg-sky-50 text-sky-700 border border-sky-200/70',
    badge: 'text-sky-700',
    hoverBorder: 'hover:border-sky-300',
    hoverText: 'group-hover:text-sky-700',
    activeRing: 'border-sky-400 ring-2 ring-sky-100',
  },
  cyan: {
    card: 'bg-cyan-100 border-cyan-300',
    tintedIcon: 'bg-cyan-200/70 text-cyan-800 border border-cyan-300',
    icon: 'bg-cyan-50 text-cyan-700 border border-cyan-200/70',
    badge: 'text-cyan-700',
    hoverBorder: 'hover:border-cyan-300',
    hoverText: 'group-hover:text-cyan-700',
    activeRing: 'border-cyan-400 ring-2 ring-cyan-100',
  },
  purple: {
    card: 'bg-purple-100 border-purple-300',
    tintedIcon: 'bg-purple-200/70 text-purple-800 border border-purple-300',
    icon: 'bg-purple-50 text-purple-700 border border-purple-200/70',
    badge: 'text-purple-700',
    hoverBorder: 'hover:border-purple-300',
    hoverText: 'group-hover:text-purple-700',
    activeRing: 'border-purple-400 ring-2 ring-purple-100',
  },
  amber: {
    card: 'bg-amber-100 border-amber-300',
    tintedIcon: 'bg-amber-200/70 text-amber-800 border border-amber-300',
    icon: 'bg-amber-50 text-amber-700 border border-amber-200/70',
    badge: 'text-amber-700',
    hoverBorder: 'hover:border-amber-300',
    hoverText: 'group-hover:text-amber-700',
    activeRing: 'border-amber-400 ring-2 ring-amber-100',
  },
  rose: {
    card: 'bg-rose-100 border-rose-300',
    tintedIcon: 'bg-rose-200/70 text-rose-800 border border-rose-300',
    icon: 'bg-rose-50 text-rose-700 border border-rose-200/70',
    badge: 'text-rose-700',
    hoverBorder: 'hover:border-rose-300',
    hoverText: 'group-hover:text-rose-700',
    activeRing: 'border-rose-400 ring-2 ring-rose-100',
  },
  slate: {
    card: 'bg-slate-100 border-slate-300',
    tintedIcon: 'bg-slate-200/70 text-slate-800 border border-slate-300',
    icon: 'bg-slate-100 text-slate-700 border border-slate-200/80',
    badge: 'text-slate-600',
    hoverBorder: 'hover:border-slate-300',
    hoverText: 'group-hover:text-slate-900',
    activeRing: 'border-slate-400 ring-2 ring-slate-100',
  },
};

export function MetricCard({
  label,
  value,
  subtext,
  subtextColor,
  valueColor,
  iconColor,
  change,
  isPositive = true,
  badge,
  icon: Icon,
  accentColor = 'emerald',
  compact = false,
  tinted = false,
  active = false,
  href,
  className = '',
  onClick,
}: MetricCardProps) {
  const theme = colorMap[accentColor] || colorMap.emerald;
  const isInteractive = Boolean(onClick || href);

  const cardSurface = active
    ? `bg-white ${theme.activeRing}`
    : tinted
      ? theme.card
      : `border-[#d5dce0] bg-white ${isInteractive ? theme.hoverBorder : ''}`;
  const iconSurface = tinted ? theme.tintedIcon : theme.icon;
  const hasFooterRow = Boolean(subtext || change);
  const inlineBadge = Boolean(badge && !hasFooterRow);

  const cardEl = (
    <div
      onClick={onClick}
      className={`relative flex flex-col justify-between h-full rounded-md border ${
        compact ? 'p-4' : 'p-5'
      } stat-card-surface transition-all duration-150 ${cardSurface} ${
        isInteractive ? 'cursor-pointer group' : ''
      } ${className}`}
    >
      <div className="flex items-center justify-between gap-2">
        <p
          className={`stat-card-title text-slate-500 truncate ${
            isInteractive ? `${theme.hoverText} transition-colors` : ''
          }`}
        >
          {label}
        </p>
        {Icon && (
          <div
            className={`flex ${
              compact ? 'h-8 w-8' : 'h-9 w-9'
            } shrink-0 items-center justify-center rounded-lg ${iconSurface}`}
          >
            <Icon size={compact ? 16 : 17} strokeWidth={1.85} className={iconColor} />
          </div>
        )}
      </div>

      <div className={compact ? 'mt-2.5' : 'mt-3'}>
        <div className={inlineBadge ? 'flex items-baseline justify-between gap-2' : ''}>
          <p className={`stat-card-value ${valueColor || 'text-slate-900'}`}>
            {typeof value === 'number' ? value.toLocaleString('en-IN') : value}
          </p>
          {inlineBadge && badge && (
            <span className={`inline-flex shrink-0 items-center stat-card-badge ${theme.badge}`}>
              {badge}
            </span>
          )}
        </div>

        {hasFooterRow && (
          <div className="mt-2 flex items-center justify-between gap-2">
            {subtext && (
              <span className={`stat-card-sub truncate ${subtextColor || ''}`}>{subtext}</span>
            )}
            {change && (
              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 stat-card-badge border ${
                  isPositive
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border-rose-100'
                }`}
              >
                {change.startsWith('+') ? (
                  <TrendingUp size={11} strokeWidth={2} />
                ) : change.startsWith('-') ? (
                  <TrendingDown size={11} strokeWidth={2} />
                ) : null}
                <span>{change}</span>
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block h-full group">
        {cardEl}
      </Link>
    );
  }

  return cardEl;
}

export default MetricCard;

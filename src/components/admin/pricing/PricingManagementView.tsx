'use client';

import React, { useState, useEffect } from 'react';
import {
  usePricingStore,
  TimePricingTier,
  LocalPricingTiers,
  OutstationPricingTiers,
  defaultDriverPricingData,
  ValetParkingPricingTier,
  defaultLocalReturnVehicleList,
  defaultOutstationReturnVehicleList,
} from '@/store/usePricingStore';
import { useToast } from '@/context/ToastContext';
import {
  DollarSign,
  TrendingUp,
  Clock,
  Car,
  Building2,
  Zap,
  CheckCircle2,
  Pencil,
  RefreshCw,
  Sun,
  Moon,
  MapPin,
  ShieldCheck,
  ChevronDown,
  Calculator,
  Bus,
  Train,
  Bike,
  Navigation,
  Check,
  Save,
  Plus,
  Calendar,
  LayoutGrid,
  List,
  Users,
} from 'lucide-react';
import DataTable, { Column } from '@/components/ui/DataTable';
import { ValetPricingConfig, PricingRule } from '@/types';

// ============================================================================
// UNIQUE STYLED FIELD COMPONENTS
// ============================================================================

interface CurrencyFieldProps {
  label: string;
  sublabel?: string;
  value: number;
  onChange: (val: number) => void;
  prefix?: string;
  unit?: string;
  accent?: 'emerald' | 'indigo' | 'amber' | 'sky';
  step?: number;
  min?: number;
  showStepper?: boolean;
}

function CurrencyField({
  label,
  sublabel,
  value,
  onChange,
  prefix = '₹',
  unit,
  accent = 'emerald',
  step = 50,
  min = 0,
  showStepper = true,
}: CurrencyFieldProps) {
  const accentClasses = {
    emerald: {
      badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      ring: 'focus-within:border-emerald-600 focus-within:ring-emerald-500/15',
      text: 'text-emerald-700',
    },
    indigo: {
      badge: 'bg-indigo-50 text-indigo-800 border-indigo-200',
      ring: 'focus-within:border-indigo-600 focus-within:ring-indigo-500/15',
      text: 'text-indigo-700',
    },
    amber: {
      badge: 'bg-amber-50 text-amber-800 border-amber-200',
      ring: 'focus-within:border-amber-600 focus-within:ring-amber-500/15',
      text: 'text-amber-700',
    },
    sky: {
      badge: 'bg-sky-50 text-sky-800 border-sky-200',
      ring: 'focus-within:border-sky-600 focus-within:ring-sky-500/15',
      text: 'text-sky-700',
    },
  }[accent];

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-slate-700 tracking-tight flex items-center gap-1.5">
          {label}
        </label>
        {sublabel && <span className="text-[10.5px] text-slate-400 font-medium">{sublabel}</span>}
      </div>

      <div
        className={`relative flex items-center bg-white rounded-lg border border-slate-300 hover:border-slate-400 transition-all duration-150 focus-within:ring-2 ${accentClasses.ring} overflow-hidden`}
      >
        <span
          className={`flex items-center justify-center font-semibold text-xs px-2.5 py-2.5 border-r select-none shrink-0 ${accentClasses.badge}`}
        >
          {prefix}
        </span>

        <input
          type="number"
          min={min}
          step="any"
          value={isNaN(value) ? '' : value}
          onChange={(e) => onChange(Math.max(min, Number(e.target.value) || 0))}
          className={`w-full px-3 py-2 text-sm font-semibold text-slate-900 bg-transparent focus:outline-none tracking-tight tabular-nums ${!showStepper
            ? '[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none'
            : ''
            }`}
        />

        {unit && (
          <span className="px-2.5 py-2 text-[10.5px] font-semibold text-slate-500 bg-slate-50 border-l border-slate-200 shrink-0">
            {unit}
          </span>
        )}

        {showStepper && (
          <div className="flex items-center pr-1.5 gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => onChange(Math.max(min, value - step))}
              title={`Decrease by ${step}`}
              className="w-6 h-6 rounded flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 text-xs font-semibold transition-colors cursor-pointer select-none"
            >
              -
            </button>
            <button
              type="button"
              onClick={() => onChange(value + step)}
              title={`Increase by ${step}`}
              className="w-6 h-6 rounded flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 text-xs font-semibold transition-colors cursor-pointer select-none"
            >
              +
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

interface TimeWindowPickerProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
  presets?: string[];
}

function TimeWindowPicker({
  label,
  value,
  onChange,
  presets = ['06:00-18:00', '18:00-06:00', '08:00-20:00', '20:00-08:00'],
}: TimeWindowPickerProps) {
  // Parse start and end time from value string e.g. "06:00-18:00"
  const parts = (value || '').split('-');
  const startTime = parts[0] || '06:00';
  const endTime = parts[1] || '18:00';

  const handleStartChange = (newStart: string) => {
    if (!newStart) return;
    onChange(`${newStart}-${endTime}`);
  };

  const handleEndChange = (newEnd: string) => {
    if (!newEnd) return;
    onChange(`${startTime}-${newEnd}`);
  };

  const calculateHours = (s: string, e: string) => {
    if (!s || !e) return 12;
    const [sH, sM] = s.split(':').map(Number);
    const [eH, eM] = e.split(':').map(Number);
    if (isNaN(sH) || isNaN(eH)) return 12;
    let mins = (eH * 60 + (eM || 0)) - (sH * 60 + (sM || 0));
    if (mins <= 0) mins += 24 * 60; // Next-day night shift wrap-around
    return Math.round((mins / 60) * 10) / 10;
  };

  return (
    <div className="space-y-1.5">
      {/* <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-slate-700 tracking-tight flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-slate-400" />
          {label}
        </label>
      </div> */}

      {/* Dual Time Pickers: Start Time & End Time */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="space-y-1">
          <span className="text-[11px] font-semibold text-slate-600 flex items-center gap-1.5">
            <Sun className="w-3.5 h-3.5 text-amber-500" /> Start Time
          </span>
          <div className="relative flex items-center bg-white rounded-lg border border-slate-300 hover:border-slate-400 focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-500/15 overflow-hidden transition-all">
            <span className="px-2.5 py-2 text-slate-400 bg-slate-50 border-r border-slate-200 text-xs flex items-center shrink-0">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
            </span>
            <input
              type="time"
              value={startTime}
              onChange={(e) => handleStartChange(e.target.value)}
              className="w-full px-2.5 py-2 text-xs font-mono font-semibold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
            />
          </div>
        </div>

        <div className="space-y-1">
          <span className="text-[11px] font-semibold text-slate-600 flex items-center gap-1.5">
            <Moon className="w-3.5 h-3.5 text-indigo-500" /> End Time
          </span>
          <div className="relative flex items-center bg-white rounded-lg border border-slate-300 hover:border-slate-400 focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-500/15 overflow-hidden transition-all">
            <span className="px-2.5 py-2 text-slate-400 bg-slate-50 border-r border-slate-200 text-xs flex items-center shrink-0">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
            </span>
            <input
              type="time"
              value={endTime}
              onChange={(e) => handleEndChange(e.target.value)}
              className="w-full px-2.5 py-2 text-xs font-mono font-semibold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

interface HourSelectorProps {
  label: string;
  value: number;
  onChange: (val: number) => void;
  options?: number[];
  unitText?: string;
}

function HourSelector({
  label,
  value,
  onChange,
  options = [2, 4, 6, 8, 10, 12, 24],
  unitText = 'hrs',
}: HourSelectorProps) {
  const isDayUnit = unitText?.toLowerCase().includes('day');
  const unitSuffix = isDayUnit ? 'd' : 'h';
  const isCustomInitially = !options.includes(value);

  const [isCustomMode, setIsCustomMode] = useState<boolean>(isCustomInitially);
  const [customStr, setCustomStr] = useState<string>(() =>
    isCustomInitially ? String(value) : ''
  );
  const inputRef = React.useRef<HTMLInputElement>(null);

  // Synchronize when value changes externally (e.g. modal opens with new tier)
  useEffect(() => {
    if (!options.includes(value)) {
      setIsCustomMode(true);
      setCustomStr(String(value));
    } else {
      setIsCustomMode(false);
      setCustomStr('');
    }
  }, [value, options]);

  const handlePresetClick = (presetVal: number) => {
    setIsCustomMode(false);
    setCustomStr('');
    onChange(presetVal);
  };

  const handleCustomChange = (raw: string) => {
    setCustomStr(raw);
    setIsCustomMode(true);
    const num = parseInt(raw, 10);
    if (!isNaN(num) && num > 0) {
      onChange(num);
    }
  };

  const handleCustomBlur = () => {
    if (isCustomMode) {
      const num = parseInt(customStr, 10);
      if (isNaN(num) || num < 1) {
        const fallback = value > 0 ? value : 1;
        setCustomStr(String(fallback));
        onChange(fallback);
      } else {
        setCustomStr(String(num));
        onChange(num);
      }
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-slate-700 tracking-tight flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-slate-400" />
          {label}
        </label>
        <span className="text-[10.5px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
          {value} {unitText}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {options.map((h) => {
          const isSelected = !isCustomMode && value === h;
          return (
            <button
              key={h}
              type="button"
              onClick={() => handlePresetClick(h)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-all cursor-pointer select-none ${isSelected
                ? 'bg-emerald-800 text-white border-emerald-900 shadow-2xs'
                : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400 hover:bg-slate-50 active:scale-95'
                }`}
            >
              {h}{unitSuffix}
            </button>
          );
        })}

        {/* Custom Value Entry Box */}
        <div
          onClick={() => {
            setIsCustomMode(true);
            if (!customStr) {
              setCustomStr(String(value));
            }
            inputRef.current?.focus();
          }}
          className={`relative flex items-center bg-white rounded-md border transition-all duration-150 cursor-text shadow-2xs overflow-hidden ${isCustomMode
            ? 'border-emerald-600 ring-2 ring-emerald-500/15'
            : 'border-slate-300 hover:border-slate-400'
            }`}
        >
          <span className="text-[11px] font-semibold text-slate-500 pl-2.5 pr-1 select-none flex items-center gap-1">
            <Pencil className="w-3 h-3 text-slate-400" />
            Custom:
          </span>
          <input
            ref={inputRef}
            type="number"
            min={1}
            placeholder="e.g. 10"
            value={isCustomMode ? customStr : ''}
            onFocus={() => {
              setIsCustomMode(true);
              if (!customStr) {
                setCustomStr(String(value));
              }
            }}
            onChange={(e) => handleCustomChange(e.target.value)}
            onBlur={handleCustomBlur}
            className="w-16 px-1 py-1.5 text-xs font-semibold text-slate-900 bg-transparent text-center focus:outline-none tabular-nums"
          />
          <span className="text-[10.5px] font-semibold text-slate-400 pr-2.5 select-none">
            {unitSuffix}
          </span>
        </div>
      </div>
    </div>
  );
}

interface MarginSplitProps {
  customerPrice: number;
  driverPrice: number;
  unitLabel?: string;
}

function MarginSplitBar({ customerPrice, driverPrice, unitLabel }: MarginSplitProps) {
  const cPrice = Math.max(0, customerPrice || 0);
  const dPrice = Math.max(0, driverPrice || 0);
  const margin = Math.max(0, cPrice - dPrice);
  const driverShare = cPrice > 0 ? Math.round((dPrice / cPrice) * 100) : 0;
  const platformShare = cPrice > 0 ? 100 - driverShare : 0;
  const isLoss = dPrice > cPrice;

  return (
    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 space-y-2">
      <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
        <span>Margin Breakdown</span>
        <span className={isLoss ? 'text-rose-600 font-semibold' : 'text-slate-800 font-semibold'}>
          {isLoss ? 'Driver payout exceeds fare!' : `Margin: ₹${margin.toLocaleString('en-IN')} (${platformShare}%)`}
        </span>
      </div>

      <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden flex">
        <div
          style={{ width: `${Math.min(100, Math.max(0, driverShare))}%` }}
          className="bg-emerald-600 transition-all duration-300"
        />
        <div
          style={{ width: `${Math.min(100, Math.max(0, platformShare))}%` }}
          className="bg-[#023526] transition-all duration-300"
        />
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-500">
        <span>Driver: <span className="text-emerald-700 font-semibold">₹{dPrice.toLocaleString('en-IN')}</span> ({driverShare}%)</span>
        <span>Platform: <span className="text-slate-800 font-semibold">₹{margin.toLocaleString('en-IN')}</span> ({platformShare}%)</span>
      </div>
    </div>
  );
}

// ============================================================================
// HELPER FOR TIME FORMATTING
// ============================================================================

function formatTimeWindow(range: string): string {
  if (!range) return 'All Day';
  if (range.includes('AM') || range.includes('PM')) return range;
  const parts = range.split('-');
  if (parts.length !== 2) return range;

  const formatPart = (p: string) => {
    const trimmed = p.trim();
    const [hStr, mStr] = trimmed.split(':');
    const h = parseInt(hStr, 10);
    if (isNaN(h)) return trimmed;
    const period = h >= 12 ? 'PM' : 'AM';
    const displayH = h % 12 === 0 ? 12 : h % 12;
    return `${displayH.toString().padStart(2, '0')}:${mStr || '00'} ${period}`;
  };

  return `${formatPart(parts[0])} – ${formatPart(parts[1])}`;
}

// ============================================================================
// CLEAN & UNIQUE DISPLAY COMPONENTS (SEPARATE CARDS PER SHIFT)
// ============================================================================

interface LocalShiftCardProps {
  shiftTitle: string;
  scopeText: string;
  timeRange: string;
  durationHours: number;
  chargeType?: string;
  distanceLimit?: number;
  customerPrice?: number;
  driverPrice?: number;
  driverPayoutPercentage?: number;
  perSecondChargeEnabled?: boolean;
  perSecondCharge?: number;
  isNight?: boolean;
  onEdit: () => void;
}

function LocalShiftCard({
  shiftTitle,
  scopeText,
  timeRange,
  durationHours,
  chargeType,
  distanceLimit = 0,
  customerPrice = 0,
  driverPrice = 0,
  driverPayoutPercentage = 80,
  perSecondChargeEnabled = false,
  perSecondCharge = 0,
  isNight = false,
  onEdit,
}: LocalShiftCardProps) {
  const driverPct = Math.min(100, Math.max(0, Math.round(driverPayoutPercentage)));
  const marginPct = 100 - driverPct;
  const computedDriverPrice =
    driverPrice > 0 ? driverPrice : Math.round((customerPrice * driverPct) / 100);
  const margin = Math.max(0, customerPrice - computedDriverPrice);

  return (
    <div className="bg-white rounded-xl border border-slate-200/90 hover:border-slate-300 p-5 space-y-3.5 shadow-xs hover:shadow-md transition-all">
      {/* Card Top Row: Shift Icon, Title, and Edit Button */}
      <div className="flex items-center justify-between pb-1">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center shadow-2xs border ${isNight
              ? 'border-indigo-100 bg-indigo-50/60 text-indigo-500'
              : 'border-amber-200/80 bg-amber-50 text-amber-500'
              }`}
          >
            {isNight ? (
              <Moon className="w-4 h-4 text-indigo-500" />
            ) : (
              <Sun className="w-4 h-4 text-amber-500" />
            )}
          </div>
          <div>
            <h4 className="text-sm font-semibold text-slate-900 tracking-tight">{shiftTitle}</h4>
            <span className="text-[11px] text-slate-400 font-medium">{scopeText}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onEdit}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer bg-[#023526] hover:bg-[#034834] text-white shadow-2xs active:scale-98"
        >
          <Pencil className="w-3.5 h-3.5 text-[#c5a880]" />
          Edit
        </button>
      </div>

      {/* Details list (no horizontal lines between items) */}
      <div className="space-y-2 text-xs">
        <div className="flex items-center justify-between py-1">
          <span className="text-slate-500 font-medium">Time Window</span>
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md border border-slate-200/80 bg-slate-50 text-slate-700">
            {formatTimeWindow(timeRange)}
          </span>
        </div>

        <div className="flex items-center justify-between py-1">
          <span className="text-slate-500 font-medium">Duration</span>
          <span className="font-semibold text-slate-800">
            {chargeType || `${durationHours} Hours Base`}
          </span>
        </div>

        <div className="flex items-center justify-between py-1">
          <span className="text-slate-500 font-medium">Distance Limit</span>
          <span className="font-semibold text-slate-800">
            {distanceLimit > 0 ? `${distanceLimit} km` : 'Unlimited'}
          </span>
        </div>

        <div className="flex items-center justify-between py-1">
          <span className="text-slate-500 font-medium">Base Fare</span>
          <span className="font-semibold text-slate-900 text-sm">
            ₹{customerPrice.toLocaleString('en-IN')}
          </span>
        </div>

        <div className="flex items-center justify-between py-1">
          <span className="text-slate-500 font-medium">Driver Payout</span>
          <span className="font-semibold text-emerald-700">
            ₹{computedDriverPrice.toLocaleString('en-IN')}{' '}
            <span className="text-slate-400 font-normal">({driverPct}%)</span>
          </span>
        </div>

        <div className="flex items-center justify-between py-1">
          <span className="text-slate-500 font-medium">Platform Margin</span>
          <span className="font-semibold text-slate-800">
            ₹{margin.toLocaleString('en-IN')}{' '}
            <span className="text-slate-400 font-normal">({marginPct}%)</span>
          </span>
        </div>

        <div className="flex items-center justify-between py-1">
          <span className="text-slate-500 font-medium">Overtime (Per-Sec)</span>
          {perSecondChargeEnabled ? (
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200">
              ₹{perSecondCharge}/sec
            </span>
          ) : (
            <span className="text-[11px] font-medium text-slate-400">Disabled</span>
          )}
        </div>
      </div>
    </div>
  );
}

interface SimpleOutstationCardProps {
  title: string;
  subtitle: string;
  badgeText: string;
  indicatorColor?: string;
  days: number;
  customerPrice?: number;
  driverPrice?: number;
  driverPayoutPercentage?: number;
  discountPercentage?: number;
  perSecondChargeEnabled?: boolean;
  perSecondCharge?: number;
  isRoundTrip?: boolean;
  note?: string;
  onEdit: () => void;
}

function SimpleOutstationCard({
  title,
  subtitle,
  badgeText,
  days,
  customerPrice = 0,
  driverPrice = 0,
  driverPayoutPercentage = 80,
  discountPercentage = 0,
  perSecondChargeEnabled = false,
  perSecondCharge = 0,
  isRoundTrip = false,
  note,
  onEdit,
}: SimpleOutstationCardProps) {
  const driverPct = Math.min(100, Math.max(0, Math.round(driverPayoutPercentage)));
  const marginPct = 100 - driverPct;
  const computedDriverPrice =
    driverPrice > 0 ? driverPrice : Math.round((customerPrice * driverPct) / 100);
  const margin = Math.max(0, customerPrice - computedDriverPrice);

  return (
    <div className="bg-white rounded-xl border border-slate-200/90 hover:border-slate-300 p-5 space-y-3.5 shadow-xs hover:shadow-md transition-all">
      {/* Card Top Row: Icon, Title, and Edit Button */}
      <div className="flex items-center justify-between pb-1">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center shadow-2xs border ${isRoundTrip
              ? 'border-indigo-100 bg-indigo-50/60 text-indigo-500'
              : 'border-sky-200/80 bg-sky-50 text-sky-600'
              }`}
          >
            {isRoundTrip ? (
              <TrendingUp className="w-4 h-4 text-indigo-500" />
            ) : (
              <Navigation className="w-4 h-4 text-sky-600" />
            )}
          </div>
          <div>
            <h4 className="text-sm font-semibold text-slate-900 tracking-tight">{title}</h4>
            <span className="text-[11px] text-slate-400 font-medium">{subtitle}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onEdit}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer bg-[#023526] hover:bg-[#034834] text-white shadow-2xs active:scale-98"
        >
          <Pencil className="w-3.5 h-3.5 text-[#c5a880]" />
          Edit
        </button>
      </div>

      {/* Details list (identical to Local Shift Card) */}
      <div className="space-y-2 text-xs">
        <div className="flex items-center justify-between py-1">
          <span className="text-slate-500 font-medium">Billing Cycle</span>
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md border border-slate-200/80 bg-slate-50 text-slate-700">
            {badgeText}
          </span>
        </div>

        <div className="flex items-center justify-between py-1">
          <span className="text-slate-500 font-medium">Coverage Duration</span>
          <span className="font-semibold text-slate-800">
            {days} Day{days > 1 ? 's' : ''} ({days * 24}h)
          </span>
        </div>

        {days > 1 && discountPercentage > 0 && (
          <div className="flex items-center justify-between py-1">
            <span className="text-slate-500 font-medium">Multi-Day Discount</span>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
              {discountPercentage}% OFF
            </span>
          </div>
        )}

        <div className="flex items-center justify-between py-1">
          <span className="text-slate-500 font-medium">Base Fare</span>
          <span className="font-semibold text-slate-900 text-sm">
            ₹{customerPrice.toLocaleString('en-IN')}
          </span>
        </div>

        <div className="flex items-center justify-between py-1">
          <span className="text-slate-500 font-medium">Driver Payout</span>
          <span className="font-semibold text-emerald-700">
            ₹{computedDriverPrice.toLocaleString('en-IN')}{' '}
            <span className="text-slate-400 font-normal">({driverPct}%)</span>
          </span>
        </div>

        <div className="flex items-center justify-between py-1">
          <span className="text-slate-500 font-medium">Platform Margin</span>
          <span className="font-semibold text-slate-800">
            ₹{margin.toLocaleString('en-IN')}{' '}
            <span className="text-slate-400 font-normal">({marginPct}%)</span>
          </span>
        </div>

        <div className="flex items-center justify-between py-1">
          <span className="text-slate-500 font-medium">Overtime (Per-Sec)</span>
          {perSecondChargeEnabled ? (
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200">
              ₹{perSecondCharge}/sec
            </span>
          ) : (
            <span className="text-[11px] font-medium text-slate-400">Disabled</span>
          )}
        </div>
      </div>

      {note && (
        <div className="pt-2 border-t border-slate-100 flex flex-col gap-1">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Package Note / Terms</span>
          <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200/80 rounded-lg p-2.5 whitespace-pre-wrap leading-relaxed">{note}</p>
        </div>
      )}
    </div>
  );
}

interface SimpleValetCardProps {
  valetParkingTier: ValetParkingPricingTier;
  onEdit: () => void;
}

function SimpleValetCard({ valetParkingTier, onEdit }: SimpleValetCardProps) {
  const customerPrice = valetParkingTier?.customerprice ?? 600;
  const driverPrice = valetParkingTier?.driverprice ?? 480;
  const margin = Math.max(0, customerPrice - driverPrice);
  const marginPct = customerPrice > 0 ? Math.round((margin / customerPrice) * 100) : 0;
  const driverPct = 100 - marginPct;
  const hours = valetParkingTier?.hours ?? 4;
  const person = valetParkingTier?.person ?? 1;

  return (
    <div className="bg-white rounded-xl border border-slate-200/90 hover:border-slate-300 p-5 space-y-3.5 shadow-xs hover:shadow-md transition-all max-w-xl">
      {/* Card Top Row: Icon, Title, and Edit Button */}
      <div className="flex items-center justify-between pb-1">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center shadow-2xs border border-amber-200/80 bg-amber-50 text-amber-600">
            <Building2 className="w-4 h-4 text-amber-600" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-slate-900 tracking-tight">Valet Parking Tariff</h4>
            <span className="text-[11px] text-slate-400 font-medium">Commercial & Private Events</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onEdit}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer bg-[#023526] hover:bg-[#034834] text-white shadow-2xs active:scale-98"
        >
          <Pencil className="w-3.5 h-3.5 text-[#c5a880]" />
          Edit
        </button>
      </div>

      {/* Details list (identical to Local Shift Card) */}
      <div className="space-y-2 text-xs">
        <div className="flex items-center justify-between py-1">
          <span className="text-slate-500 font-medium">Service Tier</span>
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md border border-slate-200/80 bg-slate-50 text-slate-700">
            Standard Event Tier
          </span>
        </div>

        <div className="flex items-center justify-between py-1">
          <span className="text-slate-500 font-medium">Service Window</span>
          <span className="font-semibold text-slate-800">
            {hours} Hours ({person} {person > 1 ? 'Captains' : 'Captain'})
          </span>
        </div>

        <div className="flex items-center justify-between py-1">
          <span className="text-slate-500 font-medium">Customer Fare</span>
          <span className="font-semibold text-slate-900 text-sm">
            ₹{customerPrice.toLocaleString('en-IN')}
          </span>
        </div>

        <div className="flex items-center justify-between py-1">
          <span className="text-slate-500 font-medium">Staff / Captain Payout</span>
          <span className="font-semibold text-emerald-700">
            ₹{driverPrice.toLocaleString('en-IN')}{' '}
            <span className="text-slate-400 font-normal">({driverPct}%)</span>
          </span>
        </div>

        <div className="flex items-center justify-between py-1">
          <span className="text-slate-500 font-medium">Platform Margin</span>
          <span className="font-semibold text-slate-800">
            ₹{margin.toLocaleString('en-IN')}{' '}
            <span className="text-slate-400 font-normal">({marginPct}%)</span>
          </span>
        </div>

        <div className="flex items-center justify-between py-1">
          <span className="text-slate-500 font-medium">Overtime (Per-Sec)</span>
          {valetParkingTier.perSecondChargeEnabled ? (
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200">
              ₹{valetParkingTier.perSecondCharge ?? 0}/sec
            </span>
          ) : (
            <span className="text-[11px] font-medium text-slate-400">Disabled</span>
          )}
        </div>
      </div>
    </div>
  );
}

interface OvertimePerSecondControlProps {
  enabled: boolean;
  rate: number;
  onToggle: (enabled: boolean) => void;
  onRateChange: (rate: number) => void;
  accent?: 'emerald' | 'indigo' | 'amber' | 'sky';
}

function OvertimePerSecondControl({
  enabled,
  rate,
  onToggle,
  onRateChange,
  accent = 'amber',
}: OvertimePerSecondControlProps) {
  const perMinute = (rate || 0) * 60;
  const perHour = (rate || 0) * 3600;

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span className="text-xs font-semibold text-slate-800">
              Overtime Per-Second Charge
            </span>
          </div>
          {/* <p className="text-[11px] text-slate-500 leading-snug">
            When enabled, extra per-second fare is collected if trip exceeds booked total time.
          </p> */}
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          onClick={() => onToggle(!enabled)}
          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${enabled ? 'bg-[#023526]' : 'bg-slate-300'
            }`}
          title={enabled ? 'Disable per-second overtime charge' : 'Enable per-second overtime charge'}
        >
          <span
            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition duration-200 ${enabled ? 'translate-x-4' : 'translate-x-0'
              }`}
          />
        </button>
      </div>

      {enabled && (
        <div className="pt-2 border-t border-slate-200/80 space-y-1.5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <CurrencyField
            label="Per-Second Overtime Rate"
            sublabel=""
            value={rate}
            onChange={onRateChange}
            unit="/sec"
            accent={accent}
            min={0}
            showStepper={false}
          />
          {/* <p className="text-[10.5px] text-slate-500 font-medium tabular-nums">
            Equivalent: <span className="text-slate-700 font-semibold">₹{perMinute.toLocaleString('en-IN', { maximumFractionDigits: 2 })}/min</span>{' '}
            • <span className="text-slate-700 font-semibold">₹{perHour.toLocaleString('en-IN', { maximumFractionDigits: 2 })}/hr</span>
          </p> */}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// MODAL EDIT TYPES & COMPONENT (CARD-SPECIFIC EDIT MODAL)
// ============================================================================

export type EditModalTarget =
  | {
    category: 'local';
    tripType: 'one_way' | 'round_trip';
    shift: 'morningHours' | 'nightHours';
    title: string;
    subTitle?: string;
    badgeText: string;
    isNight: boolean;
  }
  | {
    category: 'outstation';
    tripType: 'one_way' | 'round_trip';
    title: string;
    subTitle?: string;
    badgeText: string;
    notes?: string;
  }
  | {
    category: 'valet';
    title: string;
    subTitle?: string;
  };

interface EditPricingModalProps {
  target: EditModalTarget;
  onClose: () => void;
  localTiers: LocalPricingTiers;
  outstationTiers: OutstationPricingTiers;
  valetParkingTier: ValetParkingPricingTier;
  valetPricing?: ValetPricingConfig;
  onSaveLocalTier: (
    tripType: 'one_way' | 'round_trip',
    shift: 'morningHours' | 'nightHours',
    updatedTier: TimePricingTier
  ) => Promise<void>;
  onSaveOutstationTier: (
    tripType: 'one_way' | 'round_trip',
    updatedTier: {
      day: number;
      customerPrice?: number;
      driverPrice?: number;
      driverPayoutPercentage?: number;
      note?: string;
      discountPercentage?: number;
      perSecondChargeEnabled?: boolean;
      perSecondCharge?: number;
    }
  ) => Promise<void>;
  onSaveValetParkingTier: (updatedTier: ValetParkingPricingTier) => Promise<void>;
  onSaveValet?: (updatedValet: ValetPricingConfig) => void;
  isSaving: boolean;
}

const LOCAL_PRESET_CHARGES = [
  'Per 1 Hour',
  'Per 2 Hours',
  'Per 3 Hours',
  'Per 4 Hours',
  'Per 5 Hours',
  'Per 6 Hours',
  'Per 8 Hours',
  'Per 10 Hours',
  'Per 12 Hours',
  'Per 24 Hours',
];

function EditPricingModal({
  target,
  onClose,
  localTiers,
  outstationTiers,
  valetParkingTier,
  valetPricing,
  onSaveLocalTier,
  onSaveOutstationTier,
  onSaveValetParkingTier,
  onSaveValet,
  isSaving,
}: EditPricingModalProps) {
  // Local tier state
  const [localShift, setLocalShift] = useState<'morningHours' | 'nightHours'>(
    target.category === 'local' ? target.shift : 'morningHours'
  );

  const [draftLocalTier, setDraftLocalTier] = useState<TimePricingTier>(() => {
    if (target.category === 'local') {
      return { ...localTiers[target.tripType][target.shift] };
    }
    return { hours: 4, timeRange: '06:00-18:00', driverPayoutPercentage: 80 };
  });

  const [draftLocalDriverPct, setDraftLocalDriverPct] = useState<number>(() => {
    const tier =
      target.category === 'local'
        ? localTiers[target.tripType][target.shift]
        : { driverPayoutPercentage: 80 };
    if (typeof tier.driverPayoutPercentage === 'number') {
      return Math.min(100, Math.max(0, tier.driverPayoutPercentage));
    }
    return 80;
  });

  const [isCustomLocalBilling, setIsCustomLocalBilling] = useState<boolean>(() => {
    if (target.category === 'local') {
      const charge = localTiers[target.tripType][target.shift].chargeType;
      return Boolean(charge && !LOCAL_PRESET_CHARGES.includes(charge));
    }
    return false;
  });

  // Outstation tier state
  const [draftOutstationDays, setDraftOutstationDays] = useState<number>(() => {
    if (target.category === 'outstation') {
      return outstationTiers[target.tripType].day || 1;
    }
    return 1;
  });
  const [draftOutstationCustomerPrice, setDraftOutstationCustomerPrice] = useState<number>(() => {
    if (target.category === 'outstation') {
      return outstationTiers[target.tripType].customerPrice ?? 0;
    }
    return 0;
  });
  const [draftOutstationDriverPct, setDraftOutstationDriverPct] = useState<number>(() => {
    if (target.category === 'outstation') {
      const tier = outstationTiers[target.tripType];
      if (typeof tier.driverPayoutPercentage === 'number') {
        return Math.min(100, Math.max(0, tier.driverPayoutPercentage));
      }
    }
    return 80;
  });
  const [draftOutstationNote, setDraftOutstationNote] = useState<string>(() => {
    if (target.category === 'outstation') {
      return outstationTiers[target.tripType].note || '';
    }
    return '';
  });
  const [draftOutstationDiscountPct, setDraftOutstationDiscountPct] = useState<number>(() => {
    if (target.category === 'outstation') {
      return outstationTiers[target.tripType].discountPercentage ?? 0;
    }
    return 0;
  });
  const [draftOutstationPerSecEnabled, setDraftOutstationPerSecEnabled] = useState<boolean>(() => {
    if (target.category === 'outstation') {
      return Boolean(outstationTiers[target.tripType].perSecondChargeEnabled);
    }
    return false;
  });
  const [draftOutstationPerSecCharge, setDraftOutstationPerSecCharge] = useState<number>(() => {
    if (target.category === 'outstation') {
      return outstationTiers[target.tripType].perSecondCharge ?? 0;
    }
    return 0;
  });

  // Valet parking state
  const [draftValetParking, setDraftValetParking] = useState<ValetParkingPricingTier>(() => ({
    person: valetParkingTier?.person ?? 1,
    hours: valetParkingTier?.hours ?? 4,
    customerprice: valetParkingTier?.customerprice ?? 600,
    driverprice: valetParkingTier?.driverprice ?? 480,
    perSecondChargeEnabled: Boolean(valetParkingTier?.perSecondChargeEnabled),
    perSecondCharge: valetParkingTier?.perSecondCharge ?? 0,
  }));

  // Handle shift switch in Local edit modal
  const handleShiftSwitch = (shift: 'morningHours' | 'nightHours') => {
    if (target.category === 'local') {
      setLocalShift(shift);
      const tier = localTiers[target.tripType][shift];
      setDraftLocalTier({ ...tier });
      setDraftLocalDriverPct(
        typeof tier.driverPayoutPercentage === 'number'
          ? Math.min(100, Math.max(0, tier.driverPayoutPercentage))
          : 80
      );
      setIsCustomLocalBilling(Boolean(tier.chargeType && !LOCAL_PRESET_CHARGES.includes(tier.chargeType)));
    }
  };

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (target.category === 'local') {
      const baseCust = Number(draftLocalTier.customerPrice || 0);
      await onSaveLocalTier(target.tripType, localShift, {
        ...draftLocalTier,
        customerPrice: baseCust,
        driverPayoutPercentage: draftLocalDriverPct,
        driverPrice: Math.round((baseCust * draftLocalDriverPct) / 100),
      });
    } else if (target.category === 'outstation') {
      const outCust = Number(draftOutstationCustomerPrice || 0);
      await onSaveOutstationTier(target.tripType, {
        day: draftOutstationDays,
        customerPrice: outCust,
        driverPrice: Math.round((outCust * draftOutstationDriverPct) / 100),
        driverPayoutPercentage: draftOutstationDriverPct,
        note: draftOutstationNote,
        discountPercentage: draftOutstationDays > 1 ? draftOutstationDiscountPct : 0,
        perSecondChargeEnabled: draftOutstationPerSecEnabled,
        perSecondCharge: draftOutstationPerSecCharge,
      });
    } else if (target.category === 'valet') {
      await onSaveValetParkingTier(draftValetParking);
    }
  };

  const isNightShift = target.category === 'local' && localShift === 'nightHours';

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-2.5 sm:p-4 overflow-hidden"
    >
      <div className="bg-white rounded-xl shadow-xl border border-slate-300 max-w-lg w-full max-h-[calc(100dvh-1.25rem)] sm:max-h-[calc(100dvh-2.5rem)] flex flex-col overflow-hidden my-auto">
        {/* Modal Header */}
        <div className="shrink-0 px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-white">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center font-semibold shrink-0 shadow-2xs border ${target.category === 'local'
                ? isNightShift
                  ? 'border-indigo-100 bg-indigo-50/60 text-indigo-500'
                  : 'border-amber-200/80 bg-amber-50 text-amber-500'
                : target.category === 'outstation'
                  ? 'border-sky-200 bg-sky-50 text-sky-700'
                  : 'border-slate-200 bg-slate-50 text-slate-700'
                }`}
            >
              {target.category === 'local' ? (
                isNightShift ? <Moon className="w-4 h-4 text-indigo-500" /> : <Sun className="w-4 h-4 text-amber-500" />
              ) : target.category === 'outstation' ? (
                <MapPin className="w-4 h-4 text-sky-700" />
              ) : (
                <Building2 className="w-4 h-4 text-slate-700" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-semibold text-slate-800 tracking-tight leading-tight">
                  {target.category === 'local'
                    ? `${target.tripType === 'one_way' ? 'One-Way' : 'Round-Trip'} ${localShift === 'nightHours' ? 'Night Shift' : 'Day Shift'
                    }`
                    : target.title}
                </h3>
                {target.category === 'local' && (
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border shrink-0 ${isNightShift
                      ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                  >
                    {isNightShift ? 'Night Tariff' : 'Day Tariff'}
                  </span>
                )}
                {target.category === 'outstation' && (
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-200 shrink-0">
                    {target.badgeText}
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center font-semibold text-sm transition-colors cursor-pointer shrink-0"
          >
            ✕
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} noValidate className="flex flex-col flex-1 min-h-0 overflow-hidden">
          {/* Scrollable Form Body */}
          <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
            {/* LOCAL TIER FIELDS */}
            {target.category === 'local' && (
              <div className="space-y-3.5">
                {/* Shift Switcher */}
                {/* <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <Sun className="w-3.5 h-3.5 text-slate-400" />
                    Shift Mode
                  </label>
                  <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => handleShiftSwitch('morningHours')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${localShift === 'morningHours'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                      <Sun className="w-3.5 h-3.5 text-amber-500" />
                      Day Shift
                    </button>
                    <button
                      type="button"
                      onClick={() => handleShiftSwitch('nightHours')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${localShift === 'nightHours'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                      <Moon className="w-3.5 h-3.5 text-indigo-500" />
                      Night Shift
                    </button>
                  </div>
                </div> */}

                {/* Timing */}
                <TimeWindowPicker
                  label="Timing"
                  value={draftLocalTier.timeRange}
                  onChange={(val) => setDraftLocalTier({ ...draftLocalTier, timeRange: val })}
                />

                {/* Duration */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    Duration
                  </label>
                  <div className={`grid gap-2 transition-all ${isCustomLocalBilling ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
                    {/* Dropdown */}
                    <div className="relative flex items-center bg-white rounded-lg border border-slate-300 hover:border-slate-400 focus-within:border-slate-600 overflow-hidden transition-all">
                      <span className="px-3 py-2 text-slate-400 bg-slate-50 border-r border-slate-200 text-xs flex items-center shrink-0">
                        <Clock className="w-3.5 h-3.5 text-slate-500" />
                      </span>
                      <select
                        value={
                          isCustomLocalBilling
                            ? 'custom'
                            : (draftLocalTier.chargeType || `Per ${draftLocalTier.hours} Hour${draftLocalTier.hours > 1 ? 's' : ''}`)
                        }
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === 'custom') {
                            setIsCustomLocalBilling(true);
                            if (
                              !draftLocalTier.chargeType ||
                              LOCAL_PRESET_CHARGES.includes(draftLocalTier.chargeType)
                            ) {
                              setDraftLocalTier({
                                ...draftLocalTier,
                                chargeType: `Per ${draftLocalTier.hours || 2} Hours`,
                              });
                            }
                          } else {
                            setIsCustomLocalBilling(false);
                            const match = val.match(/\d+/);
                            const hrs = match ? parseInt(match[0], 10) : draftLocalTier.hours;
                            setDraftLocalTier({
                              ...draftLocalTier,
                              chargeType: val,
                              hours: hrs,
                            });
                          }
                        }}
                        className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-transparent focus:outline-none cursor-pointer appearance-none pr-8"
                      >
                        {LOCAL_PRESET_CHARGES.map((preset) => (
                          <option key={preset} value={preset}>
                            {preset}
                          </option>
                        ))}
                        <option value="custom">Custom...</option>
                      </select>
                      <div className="pointer-events-none absolute right-3 flex items-center text-slate-400">
                        <ChevronDown className="w-4 h-4" />
                      </div>
                    </div>

                    {/* Custom Input on Right Side */}
                    {isCustomLocalBilling && (
                      <div className="relative flex items-center bg-white rounded-lg border border-slate-300 hover:border-slate-400 focus-within:border-slate-600 overflow-hidden transition-all">
                        <span className="px-3 py-2 text-slate-400 bg-slate-50 border-r border-slate-200 text-xs flex items-center shrink-0">
                          <Pencil className="w-3.5 h-3.5 text-slate-500" />
                        </span>
                        <input
                          type="number"
                          min={1}
                          step={1}
                          placeholder="Hours"
                          value={draftLocalTier.hours > 0 ? draftLocalTier.hours : ''}
                          autoFocus
                          onKeyDown={(e) => {
                            if (['e', 'E', '+', '-', '.'].includes(e.key)) {
                              e.preventDefault();
                            }
                          }}
                          onChange={(e) => {
                            const raw = e.target.value;
                            if (raw === '') {
                              setDraftLocalTier({
                                ...draftLocalTier,
                                hours: 0,
                                chargeType: '',
                              });
                              return;
                            }
                            const num = parseInt(raw, 10);
                            if (!isNaN(num) && num > 0) {
                              setDraftLocalTier({
                                ...draftLocalTier,
                                hours: num,
                                chargeType: `Per ${num} Hour${num > 1 ? 's' : ''}`,
                              });
                            }
                          }}
                          className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-transparent focus:outline-none"
                        />
                        <span className="px-3 py-2 text-xs font-semibold text-slate-500 bg-slate-50 border-l border-slate-200 shrink-0 select-none">
                          Hours
                        </span>
                      </div>
                    )}
                  </div>
                </div>



                {/* Fares & Distance Limit */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <CurrencyField
                    label="Base Fare (₹)"
                    sublabel="Customer fare for package"
                    value={draftLocalTier.customerPrice ?? 0}
                    onChange={(val) => {
                      const cust = Math.max(0, val);
                      setDraftLocalTier({
                        ...draftLocalTier,
                        customerPrice: cust,
                        driverPrice: Math.round((cust * draftLocalDriverPct) / 100),
                      });
                    }}
                    accent={isNightShift ? 'indigo' : 'emerald'}
                    min={0}
                    step={50}
                  />

                  <CurrencyField
                    label="Driver Payout (%)"
                    sublabel={`= ₹${Math.round(((draftLocalTier.customerPrice ?? 0) * draftLocalDriverPct) / 100).toLocaleString('en-IN')}`}
                    prefix="%"
                    unit="%"
                    value={draftLocalDriverPct}
                    onChange={(val) => {
                      const pct = Math.min(100, Math.max(0, val));
                      setDraftLocalDriverPct(pct);
                      setDraftLocalTier({
                        ...draftLocalTier,
                        driverPayoutPercentage: pct,
                        driverPrice: Math.round(((draftLocalTier.customerPrice ?? 0) * pct) / 100),
                      });
                    }}
                    accent={isNightShift ? 'indigo' : 'emerald'}
                    min={0}
                    step={1}
                    showStepper={false}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Distance Limit (km) */}
                  <CurrencyField
                    label="Distance Limit"
                    sublabel="0 = Unlimited"
                    prefix="KM"
                    unit="km"
                    value={draftLocalTier.distanceLimit ?? 0}
                    onChange={(val) =>
                      setDraftLocalTier({ ...draftLocalTier, distanceLimit: Math.max(0, val) })
                    }
                    accent={isNightShift ? 'indigo' : 'emerald'}
                    min={0}
                    showStepper={false}
                  />
                </div>

                <MarginSplitBar
                  customerPrice={draftLocalTier.customerPrice ?? 0}
                  driverPrice={Math.round(((draftLocalTier.customerPrice ?? 0) * draftLocalDriverPct) / 100)}
                />

                {/* Overtime Per-Second Charge */}
                <OvertimePerSecondControl
                  enabled={Boolean(draftLocalTier.perSecondChargeEnabled)}
                  rate={draftLocalTier.perSecondCharge ?? 0}
                  onToggle={(enabled) =>
                    setDraftLocalTier({ ...draftLocalTier, perSecondChargeEnabled: enabled })
                  }
                  onRateChange={(val) =>
                    setDraftLocalTier({ ...draftLocalTier, perSecondCharge: val })
                  }
                  accent={isNightShift ? 'indigo' : 'emerald'}
                />
              </div>
            )}

            {/* OUTSTATION FIELDS */}
            {target.category === 'outstation' && (
              <div className="space-y-3.5">
                <HourSelector
                  label="Coverage Days"
                  value={draftOutstationDays}
                  onChange={setDraftOutstationDays}
                  options={[1, 2, 3, 4, 5, 7]}
                  unitText="day(s)"
                />

                {draftOutstationDays > 1 && (
                  <div className="rounded-xl border border-sky-200/80 bg-sky-50/50 p-3.5 space-y-2">
                    <CurrencyField
                      label="Multi-Day Discount Percentage"
                      sublabel={`Applied for ${draftOutstationDays} days duration`}
                      prefix="%"
                      unit="OFF"
                      value={draftOutstationDiscountPct}
                      onChange={(val) => setDraftOutstationDiscountPct(Math.min(100, Math.max(0, val)))}
                      accent="sky"
                      min={0}
                      showStepper={false}
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <CurrencyField
                    label="Base Fare (₹)"
                    sublabel="Customer fare per cycle"
                    value={draftOutstationCustomerPrice}
                    onChange={(val) => setDraftOutstationCustomerPrice(Math.max(0, val))}
                    accent="sky"
                    min={0}
                    step={100}
                  />

                  <CurrencyField
                    label="Driver Payout (%)"
                    sublabel={`= ₹${Math.round((draftOutstationCustomerPrice * draftOutstationDriverPct) / 100).toLocaleString('en-IN')}`}
                    prefix="%"
                    unit="%"
                    value={draftOutstationDriverPct}
                    onChange={(val) => {
                      const pct = Math.min(100, Math.max(0, val));
                      setDraftOutstationDriverPct(pct);
                    }}
                    accent="sky"
                    min={0}
                    step={1}
                    showStepper={false}
                  />
                </div>

                <MarginSplitBar
                  customerPrice={draftOutstationCustomerPrice}
                  driverPrice={Math.round((draftOutstationCustomerPrice * draftOutstationDriverPct) / 100)}
                />

                {/* Outstation Note textarea */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700 tracking-tight">
                    Package Note / Terms {target.tripType === 'round_trip' ? '(Round-Trip)' : '(Optional)'}
                  </label>
                  <textarea
                    rows={3}
                    value={draftOutstationNote}
                    onChange={(e) => setDraftOutstationNote(e.target.value)}
                    placeholder="Enter terms, inclusions/exclusions, food and stay policies for outstation round-trip..."
                    className="w-full px-3 py-2 text-xs text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-sky-500 focus:border-sky-500 placeholder:text-slate-400 resize-y transition-all"
                  />
                  <span className="text-[11px] text-slate-400 block">
                    This note will be saved in outstation configuration and displayed to customers and drivers.
                  </span>
                </div>

                {/* Overtime Per-Second Charge */}
                <OvertimePerSecondControl
                  enabled={draftOutstationPerSecEnabled}
                  rate={draftOutstationPerSecCharge}
                  onToggle={setDraftOutstationPerSecEnabled}
                  onRateChange={setDraftOutstationPerSecCharge}
                  accent="sky"
                />
              </div>
            )}

            {/* VALET PARKING FIELDS */}
            {target.category === 'valet' && (
              <div className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <CurrencyField
                    label="Customer Fare"
                    value={draftValetParking.customerprice}
                    onChange={(val) =>
                      setDraftValetParking({ ...draftValetParking, customerprice: val })
                    }
                    accent="amber"
                    step={50}
                    min={0}
                  />

                  <CurrencyField
                    label="Staff Payout"
                    value={draftValetParking.driverprice}
                    onChange={(val) =>
                      setDraftValetParking({ ...draftValetParking, driverprice: val })
                    }
                    accent="emerald"
                    step={50}
                    min={0}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <CurrencyField
                    label="Staff Count"
                    prefix="#"
                    unit="staff"
                    value={draftValetParking.person}
                    onChange={(val) =>
                      setDraftValetParking({ ...draftValetParking, person: Math.max(1, val) })
                    }
                    accent="amber"
                    step={1}
                    min={1}
                  />

                  <HourSelector
                    label="Duration"
                    value={draftValetParking.hours}
                    onChange={(val) =>
                      setDraftValetParking({ ...draftValetParking, hours: Math.max(1, val) })
                    }
                    options={[2, 4, 6, 8, 10, 12]}
                  />
                </div>

                {/* Margin Split Bar */}
                <MarginSplitBar
                  customerPrice={draftValetParking.customerprice}
                  driverPrice={draftValetParking.driverprice}
                />

                {/* Overtime Per-Second Charge */}
                <OvertimePerSecondControl
                  enabled={Boolean(draftValetParking.perSecondChargeEnabled)}
                  rate={draftValetParking.perSecondCharge ?? 0}
                  onToggle={(enabled) =>
                    setDraftValetParking({ ...draftValetParking, perSecondChargeEnabled: enabled })
                  }
                  onRateChange={(val) =>
                    setDraftValetParking({ ...draftValetParking, perSecondCharge: val })
                  }
                  accent="amber"
                />
              </div>
            )}
          </div>

          {/* Modal Actions Footer (Pinned at bottom, always visible) */}
          <div className="shrink-0 px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg transition-all cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 bg-[#023526] hover:bg-[#022c20] text-white text-xs font-semibold rounded-lg shadow-xs transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// HIGH-CLARITY RETURN VEHICLES SELECTOR (FOR ONE-WAY BOOKINGS)
// ============================================================================

interface ReturnVehicleSelectorProps {
  label?: string;
  badgeText: string;
  availableOptions: string[];
  selectedOptions: string[];
  onChange: (updated: string[]) => void;
  theme?: 'emerald' | 'sky';
}

function ReturnVehicleSelector({
  label = 'Return Transportation Vehicles',
  badgeText,
  availableOptions,
  selectedOptions = [],
  onChange,
}: ReturnVehicleSelectorProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [customInput, setCustomInput] = useState('');

  // Combine default presets and any custom options currently selected
  const allOptions = Array.from(new Set([...availableOptions, ...selectedOptions]));

  const getVehicleIcon = (name: string) => {
    const lower = name.toLowerCase();
    if (lower.includes('bus')) return Bus;
    if (lower.includes('train') || lower.includes('metro')) return Train;
    if (lower.includes('bike')) return Bike;
    if (lower.includes('cab') || lower.includes('taxi') || lower.includes('auto') || lower.includes('car')) return Car;
    return Navigation;
  };

  const toggleOption = (opt: string) => {
    if (selectedOptions.includes(opt)) {
      onChange(selectedOptions.filter((v) => v !== opt));
    } else {
      onChange([...selectedOptions, opt]);
    }
  };

  const handleSelectAll = () => {
    onChange([...allOptions]);
  };

  const handleClearAll = () => {
    onChange([]);
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customInput.trim();
    if (!trimmed) return;
    if (!selectedOptions.includes(trimmed)) {
      onChange([...selectedOptions, trimmed]);
    }
    setCustomInput('');
    setIsAdding(false);
  };

  const removeOption = (opt: string) => {
    onChange(selectedOptions.filter((v) => v !== opt));
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center border border-emerald-100 shrink-0">
            <Bus className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h5 className="text-sm font-semibold text-slate-900 tracking-tight">
                {label}
              </h5>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                {badgeText}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-normal mt-0.5">
              Eligible transit modes for driver return travel reimbursement
            </p>
          </div>
        </div>

        {/* Counter & Quick Actions */}
        <div className="flex items-center gap-3 self-start sm:self-auto shrink-0 text-xs">
          <span className="font-medium text-slate-600 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
            <span className="font-semibold text-slate-900">{selectedOptions.length}</span> of {allOptions.length} enabled
          </span>
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={handleSelectAll}
              className="font-semibold text-emerald-800 hover:text-emerald-950 transition-colors cursor-pointer"
            >
              Select All
            </button>
            <span className="text-slate-300">•</span>
            <button
              type="button"
              onClick={handleClearAll}
              className="font-semibold text-slate-600 hover:text-rose-600 transition-colors cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>
      </div>

      {/* Responsive Vehicle Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {allOptions.map((opt) => {
          const isSelected = selectedOptions.includes(opt);
          const Icon = getVehicleIcon(opt);
          const isCustom = !availableOptions.includes(opt);

          return (
            <div
              key={opt}
              onClick={() => toggleOption(opt)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  toggleOption(opt);
                }
              }}
              className={`group relative flex items-center justify-between p-3 rounded-lg border text-left transition-all cursor-pointer select-none ${isSelected
                ? 'border-[#023526] bg-[#023526]/5 shadow-2xs'
                : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                }`}
            >
              <div className="flex items-center gap-2.5 min-w-0 pr-2">
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${isSelected ? 'bg-[#023526] text-white' : 'bg-slate-100 text-slate-500 group-hover:bg-slate-200/70'
                    }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <span
                  className={`text-xs font-semibold truncate ${isSelected ? 'text-slate-900' : 'text-slate-700 group-hover:text-slate-900'
                    }`}
                  title={opt}
                >
                  {opt}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {isCustom && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeOption(opt);
                    }}
                    className="w-4 h-4 rounded-full flex items-center justify-center text-[11px] text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    title={`Delete ${opt}`}
                  >
                    ✕
                  </button>
                )}
                <div
                  className={`w-4 h-4 rounded-md flex items-center justify-center border transition-all ${isSelected
                    ? 'bg-[#023526] border-[#023526] text-white'
                    : 'border-slate-300 bg-white group-hover:border-slate-400'
                    }`}
                >
                  {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Custom Vehicle inline */}
      <div className="pt-1">
        {isAdding ? (
          <form onSubmit={handleAddCustom} className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              autoFocus
              placeholder="e.g. Ferry, Shared Shuttle..."
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-slate-600 w-56 shadow-2xs"
            />
            <button
              type="submit"
              disabled={!customInput.trim()}
              className="px-3.5 py-1.5 text-xs font-semibold bg-[#023526] hover:bg-[#022c20] text-white rounded-xl disabled:opacity-40 cursor-pointer shadow-2xs transition-colors"
            >
              Add Vehicle
            </button>
            <button
              type="button"
              onClick={() => {
                setIsAdding(false);
                setCustomInput('');
              }}
              className="px-3 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setIsAdding(true)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#023526] hover:text-[#011e16] transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Custom Transit Mode</span>
          </button>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export default function PricingManagementView() {
  const { toast } = useToast();
  const {
    driverPricing,
    isLoading,
    isSaving,
    valetPricing,
    pricingRules,
    fetchDriverPricing,
    saveDriverPricing,
    updateValetPricing,
    addPricingRule,
    togglePricingRuleStatus,
  } = usePricingStore();

  const [activeTab, setActiveTab] = useState<'local' | 'outstation' | 'valet' | 'rules'>('local');

  // Modal Edit Target state (null means modal is closed)
  const [editModalTarget, setEditModalTarget] = useState<EditModalTarget | null>(null);


  // Local state initialized with store data or fallback defaults
  const [localTiers, setLocalTiers] = useState<LocalPricingTiers>(
    driverPricing?.local
      ? {
        ...driverPricing.local,
        one_way: {
          ...driverPricing.local.one_way,
          returnVehicles:
            Array.isArray(driverPricing.local.one_way?.returnVehicles) ? driverPricing.local.one_way.returnVehicles : defaultLocalReturnVehicleList,
        },
      }
      : defaultDriverPricingData.local
  );
  const [outstationTiers, setOutstationTiers] = useState<OutstationPricingTiers>(
    driverPricing?.outstation
      ? {
        ...driverPricing.outstation,
        one_way: {
          ...driverPricing.outstation.one_way,
          returnVehicles:
            Array.isArray(driverPricing.outstation.one_way?.returnVehicles) ? driverPricing.outstation.one_way.returnVehicles : defaultOutstationReturnVehicleList,
        },
      }
      : defaultDriverPricingData.outstation
  );
  const [valetParkingTier, setValetParkingTier] = useState<ValetParkingPricingTier>(
    driverPricing?.valletparking || defaultDriverPricingData.valletparking!
  );
  const [valetForm, setValetForm] = useState<ValetPricingConfig>(valetPricing);

  // New Rule Form Modal state
  const [showAddRuleModal, setShowAddRuleModal] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [justRefreshed, setJustRefreshed] = useState(false);

  const handleRefreshRates = async () => {
    if (isRefreshing || isLoading) return;
    setIsRefreshing(true);
    setJustRefreshed(false);
    const minDelay = new Promise((resolve) => setTimeout(resolve, 600));

    try {
      await Promise.all([fetchDriverPricing(), minDelay]);
      setJustRefreshed(true);
      toast.success('Rates Refreshed', 'Driver pricing and rate tiers have been synchronized with the latest data.');
      setTimeout(() => {
        setJustRefreshed(false);
      }, 2500);
    } catch (err: any) {
      toast.error('Refresh Failed', 'Unable to sync pricing rates.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const [newRule, setNewRule] = useState({
    ruleName: '',
    service: 'All' as PricingRule['service'],
    condition: '',
    type: 'Percentage' as PricingRule['type'],
    value: 15,
    priority: 'Medium' as PricingRule['priority'],
    status: 'Active' as PricingRule['status'],
  });

  // Fetch driver pricing from database via Zustand on mount
  useEffect(() => {
    fetchDriverPricing();
  }, [fetchDriverPricing]);

  // Synchronize local form when store receives updated pricing data
  useEffect(() => {
    if (driverPricing) {
      if (driverPricing.local) {
        setLocalTiers({
          ...driverPricing.local,
          one_way: {
            ...driverPricing.local.one_way,
            returnVehicles:
              Array.isArray(driverPricing.local.one_way?.returnVehicles) ? driverPricing.local.one_way.returnVehicles : defaultLocalReturnVehicleList,
          },
        });
      }
      if (driverPricing.outstation) {
        setOutstationTiers({
          ...driverPricing.outstation,
          one_way: {
            ...driverPricing.outstation.one_way,
            returnVehicles:
              Array.isArray(driverPricing.outstation.one_way?.returnVehicles) ? driverPricing.outstation.one_way.returnVehicles : defaultOutstationReturnVehicleList,
          },
        });
      }
      if (driverPricing.valletparking) {
        setValetParkingTier(driverPricing.valletparking);
      }
    }
  }, [driverPricing]);

  // Handle Save Local Driver Tier via Zustand
  const handleSaveLocalTier = async (
    tripType: 'one_way' | 'round_trip',
    shift: 'morningHours' | 'nightHours',
    updatedTier: TimePricingTier
  ) => {
    const updatedLocal: LocalPricingTiers = {
      ...localTiers,
      [tripType]: {
        ...localTiers[tripType],
        [shift]: updatedTier,
      },
    };
    setLocalTiers(updatedLocal);

    const payload = {
      _id: driverPricing?._id,
      local: updatedLocal,
      outstation: outstationTiers,
      valletparking: valetParkingTier,
    };

    const res = await saveDriverPricing(payload);
    if (res.success) {
      toast.success('Local Rate Updated', res.message || 'Pricing saved to database.');
      setEditModalTarget(null);
    } else {
      toast.error('Save Failed', res.error || 'Could not save local pricing.');
    }
  };

  // Handle Save Outstation Pricing Tier via Zustand
  const handleSaveOutstationTier = async (
    tripType: 'one_way' | 'round_trip',
    updatedTier: {
      day: number;
      customerPrice?: number;
      driverPrice?: number;
      driverPayoutPercentage?: number;
      note?: string;
      discountPercentage?: number;
      perSecondChargeEnabled?: boolean;
      perSecondCharge?: number;
    }
  ) => {
    const currentMode = outstationTiers[tripType];
    const updatedOutstation: OutstationPricingTiers = {
      ...outstationTiers,
      [tripType]: {
        ...currentMode,
        day: updatedTier.day,
        customerPrice: updatedTier.customerPrice ?? currentMode.customerPrice ?? 0,
        driverPrice: updatedTier.driverPrice ?? currentMode.driverPrice ?? 0,
        driverPayoutPercentage:
          updatedTier.driverPayoutPercentage ?? currentMode.driverPayoutPercentage ?? 80,
        note: updatedTier.note !== undefined ? updatedTier.note : (currentMode.note || ''),
        discountPercentage:
          updatedTier.day > 1 ? (updatedTier.discountPercentage ?? currentMode.discountPercentage ?? 0) : 0,
        perSecondChargeEnabled:
          updatedTier.perSecondChargeEnabled ?? Boolean(currentMode.perSecondChargeEnabled),
        perSecondCharge: updatedTier.perSecondCharge ?? currentMode.perSecondCharge ?? 0,
        morningHours: {
          ...currentMode.morningHours,
          customerPrice: updatedTier.customerPrice ?? currentMode.morningHours?.customerPrice ?? 0,
          driverPrice: updatedTier.driverPrice ?? currentMode.morningHours?.driverPrice ?? 0,
          driverPayoutPercentage:
            updatedTier.driverPayoutPercentage ?? currentMode.morningHours?.driverPayoutPercentage ?? 80,
        },
        nightHours: {
          ...currentMode.nightHours,
          customerPrice: updatedTier.customerPrice ?? currentMode.nightHours?.customerPrice ?? 0,
          driverPrice: updatedTier.driverPrice ?? currentMode.nightHours?.driverPrice ?? 0,
          driverPayoutPercentage:
            updatedTier.driverPayoutPercentage ?? currentMode.nightHours?.driverPayoutPercentage ?? 80,
        },
      },
    };
    setOutstationTiers(updatedOutstation);

    const payload = {
      _id: driverPricing?._id,
      local: localTiers,
      outstation: updatedOutstation,
      valletparking: valetParkingTier,
    };

    const res = await saveDriverPricing(payload);
    if (res.success) {
      toast.success('Outstation Rate Updated', res.message || 'Pricing saved to database.');
      setEditModalTarget(null);
    } else {
      toast.error('Save Failed', res.error || 'Could not save outstation pricing.');
    }
  };

  // Handle Save Valet Parking Tier via Zustand & Database
  const handleSaveValetParkingTier = async (updatedTier: ValetParkingPricingTier) => {
    setValetParkingTier(updatedTier);

    const payload = {
      _id: driverPricing?._id,
      local: localTiers,
      outstation: outstationTiers,
      valletparking: updatedTier,
    };

    const res = await saveDriverPricing(payload);
    if (res.success) {
      toast.success('Valet Parking Rate Updated', res.message || 'Pricing saved to database.');
      setEditModalTarget(null);
    } else {
      toast.error('Save Failed', res.error || 'Could not save valet parking pricing.');
    }
  };

  // Handle Save Valet Event Pricing
  const handleSaveValet = (updatedValet: ValetPricingConfig) => {
    setValetForm(updatedValet);
    updateValetPricing(updatedValet);
    toast.success('Valet Rates Updated', 'Valet event tariff updated.');
    setEditModalTarget(null);
  };

  // Handle Update Return Vehicles for One-Way
  const handleUpdateLocalReturnVehicles = async (updated: string[]) => {
    const updatedLocal: LocalPricingTiers = {
      ...localTiers,
      one_way: {
        ...localTiers.one_way,
        returnVehicles: updated,
      },
    };
    setLocalTiers(updatedLocal);

    const payload = {
      _id: driverPricing?._id,
      local: updatedLocal,
      outstation: outstationTiers,
      valletparking: valetParkingTier,
    };

    const res = await saveDriverPricing(payload);
    if (res.success) {
      toast.success('Return Vehicles Saved', 'Local one-way return vehicles updated.');
    } else {
      toast.error('Save Failed', res.error || 'Failed to save return vehicles.');
    }
  };

  const handleUpdateOutstationReturnVehicles = async (updated: string[]) => {
    const updatedOutstation: OutstationPricingTiers = {
      ...outstationTiers,
      one_way: {
        ...outstationTiers.one_way,
        returnVehicles: updated,
      },
    };
    setOutstationTiers(updatedOutstation);

    const payload = {
      _id: driverPricing?._id,
      local: localTiers,
      outstation: updatedOutstation,
      valletparking: valetParkingTier,
    };

    const res = await saveDriverPricing(payload);
    if (res.success) {
      toast.success('Return Vehicles Saved', 'Outstation one-way return vehicles updated.');
    } else {
      toast.error('Save Failed', res.error || 'Failed to save return vehicles.');
    }
  };

  // Handle Add Surge Rule
  const handleAddRuleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRule.ruleName.trim()) return;
    addPricingRule(newRule);
    setShowAddRuleModal(false);
    setNewRule({
      ruleName: '',
      service: 'All',
      condition: '',
      type: 'Percentage',
      value: 15,
      priority: 'Medium',
      status: 'Active',
    });
    toast.success('Surge Rule Created', 'New rule added successfully.');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* ====================================================================== */}
      {/* PAGE HEADER */}
      {/* ====================================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">
            Pricing & Tariffs
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time customer fare tiers, driver payouts, and operational platform margins.
          </p>
        </div> */}


      </div>

      {/* ====================================================================== */}
      {/* 4 SLEEK STAT TILES */}
      {/* ====================================================================== */}
      {/* <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">

        <div className="bg-white rounded-md border border-slate-200/80 p-4 shadow-2xs hover:border-slate-300 transition-all space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1.5 font-semibold text-slate-700">
              <Car className="w-4 h-4 text-emerald-700" />
              Local City Base
            </span>
            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/60">
              {localTiers.one_way.morningHours.hours}h tier
            </span>
          </div>
          <div className="text-2xl font-semibold text-slate-900 tracking-tight">
            ₹{localTiers.one_way.morningHours.customerPrice.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500 flex items-center justify-between pt-1 ">
            <span>
              Driver: <span className="font-semibold text-slate-800">₹{localTiers.one_way.morningHours.driverPrice}</span>
            </span>
            <span className="text-emerald-700 font-semibold">
              ₹{localTiers.one_way.morningHours.customerPrice - localTiers.one_way.morningHours.driverPrice} margin
            </span>
          </div>
        </div>


        <div className="bg-white rounded-md border border-slate-200/80 p-4 shadow-2xs hover:border-slate-300 transition-all space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1.5 font-semibold text-slate-700">
              <TrendingUp className="w-4 h-4 text-sky-600" />
              Outstation Daily
            </span>
            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-sky-50 text-sky-800 border border-sky-200/60">
              {outstationTiers.one_way.day} Day Min
            </span>
          </div>
          <div className="text-2xl font-semibold text-slate-900 tracking-tight">
            ₹{outstationTiers.one_way.customerPrice.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500 flex items-center justify-between pt-1 ">
            <span>
              Driver: <span className="font-semibold text-slate-800">₹{outstationTiers.one_way.driverPrice}</span>
            </span>
            <span className="text-sky-700 font-semibold">
              ₹{outstationTiers.one_way.customerPrice - outstationTiers.one_way.driverPrice} margin
            </span>
          </div>
        </div>


        <div className="bg-white rounded-md border border-slate-200/80 p-4 shadow-2xs hover:border-slate-300 transition-all space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1.5 font-semibold text-slate-700">
              <Building2 className="w-4 h-4 text-amber-600" />
              Valet Parking
            </span>
            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200/60">
              {valetParkingTier.person} Person · {valetParkingTier.hours}h Tier
            </span>
          </div>
          <div className="text-2xl font-semibold text-slate-900 tracking-tight">
            ₹{valetParkingTier.customerprice.toLocaleString('en-IN')}
            <span className="text-xs text-slate-400 font-medium ml-1">/ package</span>
          </div>
          <div className="text-[11px] text-slate-500 flex items-center justify-between pt-1 ">
            <span>
              Driver: <span className="font-semibold text-slate-800">₹{valetParkingTier.driverprice}</span>
            </span>
            <span className="text-amber-800 font-semibold">
              ₹{valetParkingTier.customerprice - valetParkingTier.driverprice} margin ({valetParkingTier.customerprice > 0 ? Math.round(((valetParkingTier.customerprice - valetParkingTier.driverprice) / valetParkingTier.customerprice) * 100) : 0}%)
            </span>
          </div>
        </div>
      </div> */}

      {/* ====================================================================== */}
      {/* SERVICE MODE TABS NAVIGATION */}
      {/* ====================================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Simple & Beautiful Segmented Tabs */}
        <div className="inline-flex items-center p-1 bg-white border border-slate-200/90 rounded-xl shadow-xs">
          <button
            type="button"
            onClick={() => setActiveTab('local')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${activeTab === 'local'
              ? 'bg-[#023526] text-white shadow-2xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
          >
            <Car className={`w-3.5 h-3.5 ${activeTab === 'local' ? 'text-white' : 'text-slate-500'}`} />
            <span>Local Driver</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('outstation')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${activeTab === 'outstation'
              ? 'bg-[#023526] text-white shadow-2xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
          >
            <TrendingUp className={`w-3.5 h-3.5 ${activeTab === 'outstation' ? 'text-white' : 'text-slate-500'}`} />
            <span>Outstation</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('valet')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${activeTab === 'valet'
              ? 'bg-[#023526] text-white shadow-2xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
          >
            <Building2 className={`w-3.5 h-3.5 ${activeTab === 'valet' ? 'text-white' : 'text-slate-500'}`} />
            <span>Valet Parking</span>
          </button>
        </div>

        {/* Refresh Rates Action Button */}
        <button
          type="button"
          onClick={handleRefreshRates}
          disabled={isRefreshing || isLoading}
          className={`px-4 py-2 text-xs font-semibold rounded-xl border transition-all flex items-center gap-2 shadow-xs active:scale-95 disabled:opacity-75 cursor-pointer ${justRefreshed
            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
            : 'bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 border-slate-200/90'
            }`}
        >
          {isRefreshing || isLoading ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 text-slate-500 animate-spin" />
              <span>Refreshing...</span>
            </>
          ) : justRefreshed ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Refreshed!</span>
            </>
          ) : (
            <>
              <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
              <span>Refresh Rates</span>
            </>
          )}
        </button>
      </div>

      {/* ====================================================================== */}
      {/* TAB CONTENTS (WITH SMOOTH LOADING OVERLAY) */}
      {/* ====================================================================== */}
      <div className="relative">
        {(isRefreshing || isLoading) && (
          <div className="absolute inset-0 bg-white/80 z-20 flex flex-col items-center justify-center gap-2.5 rounded-2xl min-h-[360px] transition-all">
            <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin shadow-xs" />
            <span className="text-xs font-medium text-slate-700">Syncing live tariffs & driver pricing...</span>
          </div>
        )}

        {/* ====================================================================== */}
        {/* TAB CONTENT 1: LOCAL DRIVER PRICING STUDIO */}
        {/* ====================================================================== */}
        {activeTab === 'local' && (
          <div className="space-y-8 animate-fadeIn">
            {/* Section 1: One-Way Local Driver Tiers */}
            <div className="space-y-3.5">
              <div className="flex items-center justify-between px-0.5">
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 ring-2 ring-emerald-600/20" />
                  <h4 className="text-sm font-semibold text-slate-700 tracking-tight">One-Way Local Tiers</h4>
                </div>
                <span className="text-xs text-slate-400 font-medium hidden sm:inline">Point-to-point drop tariffs</span>
              </div>

              {/* 2 Distinct Separate Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                <LocalShiftCard
                  shiftTitle="One-Way Day Shift"
                  scopeText="Local Driver • Point-to-Point"
                  timeRange={localTiers.one_way.morningHours.timeRange}
                  durationHours={localTiers.one_way.morningHours.hours}
                  chargeType={localTiers.one_way.morningHours.chargeType}
                  distanceLimit={localTiers.one_way.morningHours.distanceLimit}
                  customerPrice={localTiers.one_way.morningHours.customerPrice}
                  driverPrice={localTiers.one_way.morningHours.driverPrice}
                  driverPayoutPercentage={localTiers.one_way.morningHours.driverPayoutPercentage}
                  perSecondChargeEnabled={localTiers.one_way.morningHours.perSecondChargeEnabled}
                  perSecondCharge={localTiers.one_way.morningHours.perSecondCharge}
                  isNight={false}
                  onEdit={() =>
                    setEditModalTarget({
                      category: 'local',
                      tripType: 'one_way',
                      shift: 'morningHours',
                      title: 'One-Way Day Shift',
                      badgeText: 'Day Tariff',
                      isNight: false,
                    })
                  }
                />

                <LocalShiftCard
                  shiftTitle="One-Way Night Shift"
                  scopeText="Local Driver • Night Drop"
                  timeRange={localTiers.one_way.nightHours.timeRange}
                  durationHours={localTiers.one_way.nightHours.hours}
                  chargeType={localTiers.one_way.nightHours.chargeType}
                  distanceLimit={localTiers.one_way.nightHours.distanceLimit}
                  customerPrice={localTiers.one_way.nightHours.customerPrice}
                  driverPrice={localTiers.one_way.nightHours.driverPrice}
                  driverPayoutPercentage={localTiers.one_way.nightHours.driverPayoutPercentage}
                  perSecondChargeEnabled={localTiers.one_way.nightHours.perSecondChargeEnabled}
                  perSecondCharge={localTiers.one_way.nightHours.perSecondCharge}
                  isNight={true}
                  onEdit={() =>
                    setEditModalTarget({
                      category: 'local',
                      tripType: 'one_way',
                      shift: 'nightHours',
                      title: 'One-Way Night Shift',
                      badgeText: 'Night Tariff',
                      isNight: true,
                    })
                  }
                />
              </div>

              {/* Local One-Way Return Vehicles Section */}
              <div className="pt-1">
                <ReturnVehicleSelector
                  badgeText="Local One-Way"
                  availableOptions={defaultLocalReturnVehicleList}
                  selectedOptions={localTiers.one_way?.returnVehicles ?? defaultLocalReturnVehicleList}
                  onChange={handleUpdateLocalReturnVehicles}
                  theme="emerald"
                />
              </div>
            </div>

            {/* Section 2: Round-Trip Local Driver Packages */}
            <div className="space-y-3.5">
              <div className="flex items-center justify-between px-0.5">
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 ring-2 ring-indigo-600/20" />
                  <h4 className="text-sm font-semibold text-slate-700 tracking-tight">Round-Trip Local Packages</h4>
                </div>
                <span className="text-xs text-slate-400 font-medium hidden sm:inline">Return journey package tariffs</span>
              </div>

              {/* 2 Distinct Separate Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                <LocalShiftCard
                  shiftTitle="Round-Trip Day Shift"
                  scopeText="Local Driver • Return Journey"
                  timeRange={localTiers.round_trip.morningHours.timeRange}
                  durationHours={localTiers.round_trip.morningHours.hours}
                  chargeType={localTiers.round_trip.morningHours.chargeType}
                  distanceLimit={localTiers.round_trip.morningHours.distanceLimit}
                  customerPrice={localTiers.round_trip.morningHours.customerPrice}
                  driverPrice={localTiers.round_trip.morningHours.driverPrice}
                  driverPayoutPercentage={localTiers.round_trip.morningHours.driverPayoutPercentage}
                  perSecondChargeEnabled={localTiers.round_trip.morningHours.perSecondChargeEnabled}
                  perSecondCharge={localTiers.round_trip.morningHours.perSecondCharge}
                  isNight={false}
                  onEdit={() =>
                    setEditModalTarget({
                      category: 'local',
                      tripType: 'round_trip',
                      shift: 'morningHours',
                      title: 'Round-Trip Day Shift',
                      badgeText: 'Day Return',
                      isNight: false,
                    })
                  }
                />

                <LocalShiftCard
                  shiftTitle="Round-Trip Night Shift"
                  scopeText="Local Driver • Night Return"
                  timeRange={localTiers.round_trip.nightHours.timeRange}
                  durationHours={localTiers.round_trip.nightHours.hours}
                  chargeType={localTiers.round_trip.nightHours.chargeType}
                  distanceLimit={localTiers.round_trip.nightHours.distanceLimit}
                  customerPrice={localTiers.round_trip.nightHours.customerPrice}
                  driverPrice={localTiers.round_trip.nightHours.driverPrice}
                  driverPayoutPercentage={localTiers.round_trip.nightHours.driverPayoutPercentage}
                  perSecondChargeEnabled={localTiers.round_trip.nightHours.perSecondChargeEnabled}
                  perSecondCharge={localTiers.round_trip.nightHours.perSecondCharge}
                  isNight={true}
                  onEdit={() =>
                    setEditModalTarget({
                      category: 'local',
                      tripType: 'round_trip',
                      shift: 'nightHours',
                      title: 'Round-Trip Night Shift',
                      badgeText: 'Night Return',
                      isNight: true,
                    })
                  }
                />
              </div>
            </div>
          </div>
        )}

        {/* ====================================================================== */}
        {/* TAB CONTENT 2: OUTSTATION PRICING STUDIO */}
        {/* ====================================================================== */}
        {activeTab === 'outstation' && (
          <div className="space-y-8 animate-fadeIn">
            {/* Outstation Driver Tariffs Section */}
            <div className="space-y-3.5">
              <div className="flex items-center justify-between px-0.5">
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-600 ring-2 ring-sky-600/20" />
                  <h4 className="text-sm font-semibold text-slate-700 tracking-tight">Outstation Driver Tariffs</h4>
                </div>
                <span className="text-xs text-slate-400 font-medium hidden sm:inline">Intercity & tour package tariffs</span>
              </div>

              {/* 2 Symmetrical Cards: One-Way and Round-Trip */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                <SimpleOutstationCard
                  title="Intercity One-Way Tariff"
                  subtitle="Point-to-point drop"
                  badgeText="Daily Cycle"
                  days={outstationTiers.one_way.day}
                  customerPrice={outstationTiers.one_way.customerPrice}
                  driverPrice={outstationTiers.one_way.driverPrice}
                  driverPayoutPercentage={outstationTiers.one_way.driverPayoutPercentage}
                  discountPercentage={outstationTiers.one_way.discountPercentage}
                  perSecondChargeEnabled={outstationTiers.one_way.perSecondChargeEnabled}
                  perSecondCharge={outstationTiers.one_way.perSecondCharge}
                  note={outstationTiers.one_way.note}
                  isRoundTrip={false}
                  onEdit={() =>
                    setEditModalTarget({
                      category: 'outstation',
                      tripType: 'one_way',
                      title: 'One-Way Outstation Tariff',
                      badgeText: 'Daily Cycle',
                    })
                  }
                />

                <SimpleOutstationCard
                  title="Round-Trip Outstation Packages"
                  subtitle="Tour & multi-day return"
                  badgeText="Tour / Multi-Day"
                  days={outstationTiers.round_trip.day}
                  customerPrice={outstationTiers.round_trip.customerPrice}
                  driverPrice={outstationTiers.round_trip.driverPrice}
                  driverPayoutPercentage={outstationTiers.round_trip.driverPayoutPercentage}
                  discountPercentage={outstationTiers.round_trip.discountPercentage}
                  perSecondChargeEnabled={outstationTiers.round_trip.perSecondChargeEnabled}
                  perSecondCharge={outstationTiers.round_trip.perSecondCharge}
                  note={outstationTiers.round_trip.note}
                  isRoundTrip={true}
                  onEdit={() =>
                    setEditModalTarget({
                      category: 'outstation',
                      tripType: 'round_trip',
                      title: 'Round-Trip Outstation Packages',
                      badgeText: 'Tour / Multi-Day',
                    })
                  }
                />
              </div>

              {/* Outstation One-Way Return Vehicles Section */}
              <div className="pt-1">
                <ReturnVehicleSelector
                  badgeText="Outstation One-Way"
                  availableOptions={defaultOutstationReturnVehicleList}
                  selectedOptions={outstationTiers.one_way?.returnVehicles ?? defaultOutstationReturnVehicleList}
                  onChange={handleUpdateOutstationReturnVehicles}
                  theme="sky"
                />
              </div>
            </div>
          </div>
        )}

        {/* ====================================================================== */}
        {/* TAB CONTENT 3: VALET PRICING STUDIO */}
        {/* ====================================================================== */}
        {activeTab === 'valet' && (
          <div className="space-y-6 animate-fadeIn">
            <SimpleValetCard
              valetParkingTier={valetParkingTier}
              onEdit={() =>
                setEditModalTarget({
                  category: 'valet',
                  title: 'Valet Parking Tariff',
                })
              }
            />
          </div>
        )}

        {/* ====================================================================== */}
        {/* TAB CONTENT 4: SURGE RULES STUDIO */}
        {/* ====================================================================== */}
        {activeTab === 'rules' &&
          (() => {
            const ruleColumns: Column<PricingRule>[] = [
              {
                key: 'ruleName',
                header: 'Rule Identifier',
                render: (r) => (
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-semibold shrink-0">
                      <Zap className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-semibold text-slate-900">{r.ruleName}</div>
                      <div className="text-[10px] text-slate-400 font-mono">ID: {r.id}</div>
                    </div>
                  </div>
                ),
              },
              {
                key: 'service',
                header: 'Applicable Services',
                render: (r) => (
                  <span className="px-2.5 py-1 rounded-full text-[10.5px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                    {r.service}
                  </span>
                ),
              },
              {
                key: 'condition',
                header: 'Trigger Condition',
                render: (r) => <span className="text-xs text-slate-600 font-medium">{r.condition}</span>,
              },
              {
                key: 'value',
                header: 'Surge Surcharge',
                render: (r) => (
                  <span className="font-semibold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                    +{r.value}
                    {r.type === 'Percentage' ? '%' : ' ₹'}
                  </span>
                ),
              },
              {
                key: 'priority',
                header: 'Priority',
                render: (r) => (
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${r.priority === 'High'
                      ? 'bg-rose-100 text-rose-800 border border-rose-200'
                      : 'bg-blue-100 text-blue-800 border border-blue-200'
                      }`}
                  >
                    {r.priority}
                  </span>
                ),
              },
              {
                key: 'status',
                header: 'Status',
                render: (r) => (
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1 w-fit ${r.status === 'Active'
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      : 'bg-slate-100 text-slate-500 border border-slate-200'
                      }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${r.status === 'Active' ? 'bg-emerald-600' : 'bg-slate-400'
                        }`}
                    />
                    {r.status}
                  </span>
                ),
              },
              {
                key: 'action',
                header: 'Action',
                align: 'right',
                render: (r) => (
                  <button
                    onClick={() => togglePricingRuleStatus(r.id)}
                    className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${r.status === 'Active'
                      ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                      : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                      }`}
                  >
                    {r.status === 'Active' ? 'Disable' : 'Enable'}
                  </button>
                ),
              },
            ];

            return (
              <div className="space-y-4 animate-fadeIn">
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
                  <DataTable<PricingRule>
                    columns={ruleColumns}
                    data={pricingRules}
                    keyExtractor={(r) => r.id}
                    pageSize={5}
                    searchPlaceholder="Filter rules by name or condition..."
                    searchFilterKeys={['ruleName', 'service', 'condition']}
                    emptyMessage="No dynamic surge rules configured."
                    headerActions={
                      <button
                        onClick={() => setShowAddRuleModal(true)}
                        className="flex items-center gap-1.5 px-4 py-2 bg-[#023526] text-white text-xs font-semibold rounded-xl hover:bg-emerald-900 transition-all shadow-sm"
                      >
                        <Plus className="w-4 h-4" /> Add Dynamic Rule
                      </button>
                    }
                  />
                </div>
              </div>
            );
          })()}
      </div>

      {/* ====================================================================== */}
      {/* EDIT PRICING MODAL (OPENS FOR THE EXACT CLICKED CARD) */}
      {/* ====================================================================== */}
      {editModalTarget && (
        <EditPricingModal
          target={editModalTarget}
          onClose={() => setEditModalTarget(null)}
          localTiers={localTiers}
          outstationTiers={outstationTiers}
          valetParkingTier={valetParkingTier}
          valetPricing={valetForm}
          onSaveLocalTier={handleSaveLocalTier}
          onSaveOutstationTier={handleSaveOutstationTier}
          onSaveValetParkingTier={handleSaveValetParkingTier}
          onSaveValet={handleSaveValet}
          isSaving={isSaving}
        />
      )}

      {/* ====================================================================== */}
      {/* ADD SURGE RULE MODAL */}
      {/* ====================================================================== */}
      {showAddRuleModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-2.5 sm:p-4 overflow-hidden">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-300 max-w-md w-full max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2.5rem)] flex flex-col overflow-hidden my-auto">
            <div className="shrink-0 px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0">
                  <Zap className="w-4 h-4" />
                </div>
                <h3 className="text-sm sm:text-base font-semibold text-slate-900 tracking-tight">
                  Add Dynamic Surge Rule
                </h3>
              </div>
              <button
                onClick={() => setShowAddRuleModal(false)}
                className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center font-semibold shrink-0 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddRuleSubmit} noValidate className="flex flex-col flex-1 min-h-0 overflow-hidden text-xs">
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Rule Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Festival Eve Surge"
                    value={newRule.ruleName}
                    onChange={(e) => setNewRule({ ...newRule, ruleName: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-3 focus:ring-emerald-500/20 focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Target Service Scope</label>
                  <select
                    value={newRule.service}
                    onChange={(e) => setNewRule({ ...newRule, service: e.target.value as any })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-3 focus:ring-emerald-500/20 focus:border-emerald-600 focus:outline-none bg-white"
                  >
                    <option value="All">All Services (Universal)</option>
                    <option value="Local Driver">Local Driver Only</option>
                    <option value="Outstation Driver">Outstation Driver Only</option>
                    <option value="Valet Staff">Valet Staff Only</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Trigger Condition</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Heavy Rain Warning or 18:00 - 23:00"
                    value={newRule.condition}
                    onChange={(e) => setNewRule({ ...newRule, condition: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-3 focus:ring-emerald-500/20 focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Surge Type</label>
                    <select
                      value={newRule.type}
                      onChange={(e) => setNewRule({ ...newRule, type: e.target.value as any })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-3 focus:ring-emerald-500/20 focus:border-emerald-600 focus:outline-none bg-white"
                    >
                      <option value="Percentage">Percentage (%)</option>
                      <option value="Fixed">Fixed Amount (₹)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Surcharge Value</label>
                    <input
                      type="number"
                      value={newRule.value}
                      onChange={(e) => setNewRule({ ...newRule, value: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-3 focus:ring-emerald-500/20 focus:border-emerald-600 focus:outline-none font-semibold"
                    />
                  </div>
                </div>
              </div>

              <div className="shrink-0 flex justify-end gap-2 px-5 py-3.5 border-t border-slate-100 bg-slate-50/60">
                <button
                  type="button"
                  onClick={() => setShowAddRuleModal(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 font-semibold rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#023526] hover:bg-emerald-900 text-white font-semibold rounded-xl shadow-sm cursor-pointer"
                >
                  Create Surge Rule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* surge rule modal ends above */}
    </div>
  );
}

// Icon helper for round trip
function RotateCcwIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

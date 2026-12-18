'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Car,
  CarFront,
  Gem,
  Moon,
  RefreshCw,
  Sun,
  Truck,
} from 'lucide-react';
import { vehicleTypes } from '@/data/websiteData';
import { DriverPricingData, defaultDriverPricingData } from '@/store/usePricingStore';

interface FareCalculatorProps {
  onOpenBooking: (serviceType: string, initialData?: any) => void;
}

const VEHICLE_ICONS: Record<string, typeof Car> = {
  Hatchback: Car,
  Sedan: CarFront,
  'SUV / MUV': Truck,
  'Luxury / Premium': Gem,
};

export default function FareCalculator({ onOpenBooking }: FareCalculatorProps) {
  const [pricing, setPricing] = useState<DriverPricingData>(defaultDriverPricingData);
  const [isLoadingPricing, setIsLoadingPricing] = useState(false);

  const [serviceCategory, setServiceCategory] = useState<'local' | 'outstation' | 'valet'>('local');
  const [localTripType, setLocalTripType] = useState<'one_way' | 'round_trip'>('one_way');
  const [localShift, setLocalShift] = useState<'morningHours' | 'nightHours'>('morningHours');
  const [localHours, setLocalHours] = useState(4);
  const [selectedVehicle, setSelectedVehicle] = useState('Sedan');

  const [outstationTripType, setOutstationTripType] = useState<'one_way' | 'round_trip'>('one_way');
  const [outstationShift, setOutstationShift] = useState<'morningHours' | 'nightHours'>('morningHours');
  const [outstationHours, setOutstationHours] = useState(12);
  const [outstationNightStay, setOutstationNightStay] = useState(1);

  const [valetStaff, setValetStaff] = useState(6);
  const [valetHours, setValetHours] = useState(5);

  const fetchCharges = useCallback(async () => {
    try {
      setIsLoadingPricing(true);
      const res = await fetch('/api/common/charges', {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' },
      });
      const json = await res.json();
      if (res.ok && json.success) {
        const list = Array.isArray(json.data) ? json.data : [json.data];
        if (list.length > 0 && list[0]) {
          const item = list[0];
          setPricing({
            ...defaultDriverPricingData,
            ...item,
            local: {
              one_way: {
                ...defaultDriverPricingData.local.one_way,
                ...(item.local?.one_way || {}),
              },
              round_trip: {
                ...defaultDriverPricingData.local.round_trip,
                ...(item.local?.round_trip || {}),
              },
            },
            outstation: {
              one_way: {
                ...defaultDriverPricingData.outstation.one_way,
                ...(item.outstation?.one_way || {}),
              },
              round_trip: {
                ...defaultDriverPricingData.outstation.round_trip,
                ...(item.outstation?.round_trip || {}),
              },
            },
            valletparking: {
              ...defaultDriverPricingData.valletparking,
              ...(item.valletparking || {}),
            },
          });
        }
      }
    } catch (err) {
      console.error('Failed to load dynamic pricing:', err);
    } finally {
      setIsLoadingPricing(false);
    }
  }, []);

  useEffect(() => {
    fetchCharges();
  }, [fetchCharges]);

  useEffect(() => {
    const tier = pricing?.local?.[localTripType]?.[localShift];
    if (tier?.hours) {
      setLocalHours((prev) => Math.max(tier.hours, prev));
    }
  }, [localTripType, localShift, pricing]);

  const activeLocalTier = useMemo(() => {
    const tripObj = pricing?.local?.[localTripType] || defaultDriverPricingData.local[localTripType];
    return tripObj?.[localShift] || tripObj?.morningHours || defaultDriverPricingData.local.one_way.morningHours;
  }, [pricing, localTripType, localShift]);

  const localFare = useMemo(() => {
    const baseHours = activeLocalTier.hours || 4;
    const basePrice = Number((activeLocalTier as any).customerPrice) || 400;
    const extraHours = Math.max(0, localHours - baseHours);
    const hourlyRate = Math.max(50, Math.round(basePrice / baseHours));
    const durationCharge = extraHours * hourlyRate;
    const vehObj = vehicleTypes.find((v) => v.type === selectedVehicle);
    const mult = vehObj ? vehObj.multiplier : 1.0;
    const subtotalBeforeVeh = basePrice + durationCharge;
    const vehicleExtra = Math.round(subtotalBeforeVeh * (mult - 1.0));
    const taxableTotal = subtotalBeforeVeh + vehicleExtra;
    const tax = Math.round(taxableTotal * 0.18);
    const total = taxableTotal + tax;
    return {
      basePrice,
      baseHours,
      extraHours,
      durationCharge,
      vehicleExtra,
      taxableTotal,
      tax,
      total,
    };
  }, [activeLocalTier, localHours, selectedVehicle]);

  const activeOutstationTier = useMemo(() => {
    const tripObj =
      pricing?.outstation?.[outstationTripType] || defaultDriverPricingData.outstation[outstationTripType];
    return {
      packagePrice: Number((tripObj as any)?.customerPrice) || (outstationTripType === 'one_way' ? 1500 : 2000),
      shiftTier:
        tripObj?.[outstationShift] ||
        tripObj?.morningHours ||
        defaultDriverPricingData.outstation.one_way.morningHours,
    };
  }, [pricing, outstationTripType, outstationShift]);

  const outstationFare = useMemo(() => {
    const { packagePrice, shiftTier } = activeOutstationTier;
    const baseHours = shiftTier.hours || 12;
    const basePrice = Number((shiftTier as any).customerPrice) || packagePrice || 1500;
    const extraHours = Math.max(0, outstationHours - baseHours);
    const hourlyRate = Math.max(75, Math.round(basePrice / baseHours));
    const durationCharge = extraHours * hourlyRate;
    const vehObj = vehicleTypes.find((v) => v.type === selectedVehicle);
    const mult = vehObj ? vehObj.multiplier : 1.0;
    const subtotalBeforeVeh = basePrice + durationCharge;
    const vehicleExtra = Math.round(subtotalBeforeVeh * (mult - 1.0));
    const foodBlocks = Math.ceil(outstationHours / 12);
    const foodAllowance = foodBlocks * 300;
    const nightAllowance = outstationNightStay * 400;
    const taxableTotal = subtotalBeforeVeh + vehicleExtra + foodAllowance + nightAllowance;
    const tax = Math.round(taxableTotal * 0.18);
    const total = taxableTotal + tax;
    return {
      basePrice,
      baseHours,
      extraHours,
      durationCharge,
      vehicleExtra,
      foodAllowance,
      nightAllowance,
      taxableTotal,
      tax,
      total,
    };
  }, [activeOutstationTier, outstationHours, selectedVehicle, outstationNightStay]);

  const activeValetConfig = useMemo(
    () => pricing?.valletparking || defaultDriverPricingData.valletparking!,
    [pricing],
  );

  const valetFare = useMemo(() => {
    const standardPrice = activeValetConfig.customerprice || 600;
    const standardHours = activeValetConfig.hours || 4;
    const standardStaff = activeValetConfig.person || 1;
    const ratePerStaffHour = Math.max(
      50,
      Math.round(standardPrice / (standardHours * standardStaff || 1)),
    );
    const totalHoursStaff = valetStaff * valetHours;
    const baseAmount = totalHoursStaff * ratePerStaffHour;
    const tax = Math.round(baseAmount * 0.18);
    const total = baseAmount + tax;
    return { ratePerStaffHour, baseAmount, tax, total };
  }, [activeValetConfig, valetStaff, valetHours]);

  const activeQuote =
    serviceCategory === 'local'
      ? {
        title: 'Hourly Local Acting Driver',
        subtotal: localFare.taxableTotal,
        tax: localFare.tax,
        total: localFare.total,
      }
      : serviceCategory === 'outstation'
        ? {
          title: 'Outstation Highway Driver',
          subtotal: outstationFare.taxableTotal,
          tax: outstationFare.tax,
          total: outstationFare.total,
        }
        : {
          title: 'Luxury Event Valet Parking',
          subtotal: valetFare.baseAmount,
          tax: valetFare.tax,
          total: valetFare.total,
        };

  const handleBookEstimatedFare = () => {
    onOpenBooking(serviceCategory, {
      serviceCategory,
      tripType:
        serviceCategory === 'local'
          ? localTripType
          : serviceCategory === 'outstation'
            ? outstationTripType
            : 'event',
      shift: serviceCategory === 'local' ? localShift : outstationShift,
      durationHours:
        serviceCategory === 'local'
          ? localHours
          : serviceCategory === 'outstation'
            ? outstationHours
            : valetHours,
      vehicleType: selectedVehicle,
      outstationHours,
      outstationNightStay,
      valetStaff,
      valetHours,
      estimatedTotal: activeQuote.total,
    });
  };

  return (
    <section id="fare-estimator" className="bg-[#f7f4ee] py-12 sm:py-12">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="eyebrow-label text-[#9c7f56]">Instant Fare Estimator</p>
            <h2 className="mt-2.5 text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-[-0.025em] text-[#023526] leading-[1.12]">
              Know your fare{' '}
              <span className="bg-gradient-to-r from-[#023526] via-[#8c6d43] to-[#c5a880] bg-clip-text text-transparent">
                before
              </span>{' '}
              the keys change hands.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
              Transparent, itemised pricing in Indian Rupees synced with live platform rates.
            </p>
          </div>
          <button
            type="button"
            onClick={fetchCharges}
            disabled={isLoadingPricing}
            className="self-start md:self-auto inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-[#023526] hover:border-[#c5a880] cursor-pointer shadow-2xs"
          >
            <RefreshCw className={`size-3.5 text-[#9c7f56] ${isLoadingPricing ? 'animate-spin' : ''}`} />
            <span>Sync Live Tariffs</span>
          </button>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Left 7 Cols: Controls */}
          <div className="lg:col-span-7 rounded-3xl border border-stone-200/90 bg-white p-6 shadow-elegant sm:p-9 space-y-7">
            <div>
              <p className="text-[13px] font-semibold text-[#023526] mb-2.5">Service</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-2xl bg-[#f7f4ee] p-1.5 border border-stone-200/70">
                {[
                  {
                    id: 'local' as const,
                    label: 'Local City Driver',
                    hint: `from ₹${localFare.basePrice} / ${localFare.baseHours} hrs`,
                  },
                  {
                    id: 'outstation' as const,
                    label: 'Highway Outstation',
                    hint: `from ₹${outstationFare.basePrice} / ${outstationFare.baseHours} hrs`,
                  },
                  {
                    id: 'valet' as const,
                    label: 'Event Valet Parking',
                    hint: `₹${valetFare.ratePerStaffHour} / staff / hr`,
                  },
                ].map((opt) => {
                  const active = serviceCategory === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setServiceCategory(opt.id)}
                      className={`rounded-xl px-3.5 py-2.5 text-left transition-all cursor-pointer ${active ? 'bg-[#023526] text-[#f7f4ee] shadow-sm' : 'text-slate-700 hover:bg-white/70'
                        }`}
                    >
                      <span className="block text-[14px] font-semibold">{opt.label}</span>
                      <span className={`block text-xs mt-0.5 ${active ? 'text-[#e3cca8]' : 'text-slate-500'}`}>
                        {opt.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {serviceCategory !== 'valet' && (
              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <p className="text-[13px] font-semibold text-[#023526] mb-2.5">Trip Type</p>
                  <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[#f7f4ee] p-1.5 border border-stone-200/70">
                    {(['one_way', 'round_trip'] as const).map((t) => {
                      const active = (serviceCategory === 'local' ? localTripType : outstationTripType) === t;
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={() =>
                            serviceCategory === 'local' ? setLocalTripType(t) : setOutstationTripType(t)
                          }
                          className={`rounded-xl py-2.5 text-[13px] font-semibold transition-all cursor-pointer ${active ? 'bg-[#023526] text-[#f7f4ee] shadow-xs' : 'text-slate-700 hover:bg-white/70'
                            }`}
                        >
                          {t === 'one_way' ? 'One-Way' : 'Round Trip'}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-[13px] font-semibold text-[#023526] mb-2.5">Shift Timing</p>
                  <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[#f7f4ee] p-1.5 border border-stone-200/70">
                    {(['morningHours', 'nightHours'] as const).map((s) => {
                      const active = (serviceCategory === 'local' ? localShift : outstationShift) === s;
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() =>
                            serviceCategory === 'local' ? setLocalShift(s) : setOutstationShift(s)
                          }
                          className={`rounded-xl py-2.5 text-[13px] font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${active ? 'bg-[#023526] text-[#f7f4ee] shadow-xs' : 'text-slate-700 hover:bg-white/70'
                            }`}
                        >
                          {s === 'morningHours' ? (
                            <Sun className="size-3.5 text-[#c5a880]" />
                          ) : (
                            <Moon className="size-3.5 text-[#c5a880]" />
                          )}
                          <span>{s === 'morningHours' ? 'Day' : 'Night'}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Duration Stepper + Slider */}
            <div>
              <p className="text-[13px] font-semibold text-[#023526] mb-2.5">Duration</p>
              <div className="grid items-center gap-5 sm:grid-cols-[auto_minmax(0,1fr)]">
                <div className="inline-flex items-center gap-3 rounded-2xl border border-stone-200 bg-[#faf8f5] px-3 py-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (serviceCategory === 'local') {
                        setLocalHours(Math.max(Math.min(2, localFare.baseHours), localHours - 1));
                      } else if (serviceCategory === 'outstation') {
                        const next = Math.max(6, outstationHours - 2);
                        setOutstationHours(next);
                        setOutstationNightStay(Math.max(0, Math.floor(next / 24)));
                      } else {
                        setValetHours(Math.max(2, valetHours - 1));
                      }
                    }}
                    className="grid size-8 place-items-center rounded-xl bg-white border border-stone-200 font-semibold text-[#023526] hover:bg-stone-100 cursor-pointer"
                  >
                    −
                  </button>
                  <span className="min-w-[72px] text-center text-base font-semibold text-[#023526] tabular-nums">
                    {serviceCategory === 'local'
                      ? `${localHours} hrs`
                      : serviceCategory === 'outstation'
                        ? `${outstationHours} hrs`
                        : `${valetHours} hrs`}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (serviceCategory === 'local') {
                        setLocalHours(Math.min(16, localHours + 1));
                      } else if (serviceCategory === 'outstation') {
                        const next = Math.min(72, outstationHours + 2);
                        setOutstationHours(next);
                        setOutstationNightStay(Math.max(0, Math.floor(next / 24)));
                      } else {
                        setValetHours(Math.min(16, valetHours + 1));
                      }
                    }}
                    className="grid size-8 place-items-center rounded-xl bg-white border border-stone-200 font-semibold text-[#023526] hover:bg-stone-100 cursor-pointer"
                  >
                    +
                  </button>
                </div>

                <div>
                  <input
                    type="range"
                    min={
                      serviceCategory === 'local'
                        ? Math.min(2, localFare.baseHours)
                        : serviceCategory === 'outstation'
                          ? 6
                          : 2
                    }
                    max={serviceCategory === 'outstation' ? 72 : 16}
                    step={serviceCategory === 'outstation' ? 2 : 1}
                    value={
                      serviceCategory === 'local'
                        ? localHours
                        : serviceCategory === 'outstation'
                          ? outstationHours
                          : valetHours
                    }
                    onChange={(e) => {
                      const val = parseInt(e.target.value);
                      if (serviceCategory === 'local') setLocalHours(val);
                      else if (serviceCategory === 'outstation') {
                        setOutstationHours(val);
                        setOutstationNightStay(Math.max(0, Math.floor(val / 24)));
                      } else setValetHours(val);
                    }}
                    className="w-full h-2 rounded-lg bg-stone-200 accent-[#023526] cursor-pointer"
                  />
                  <div className="mt-2 flex justify-between text-xs text-slate-500">
                    <span>
                      {serviceCategory === 'local'
                        ? `${localFare.baseHours} hrs base`
                        : serviceCategory === 'outstation'
                          ? `${outstationFare.baseHours} hrs base`
                          : '2 hrs minimum'}
                    </span>
                    <span>{serviceCategory === 'outstation' ? '72 hrs (3 Days)' : '16 hrs'}</span>
                  </div>
                </div>
              </div>
            </div>

            {serviceCategory === 'valet' ? (
              <div>
                <p className="text-[13px] font-semibold text-[#023526] mb-2.5">Valet Staff Count</p>
                <div className="flex flex-wrap items-center gap-4">
                  <div className="inline-flex items-center gap-3 rounded-2xl border border-stone-200 bg-[#faf8f5] px-3 py-2">
                    <button
                      type="button"
                      onClick={() => setValetStaff(Math.max(2, valetStaff - 1))}
                      className="grid size-8 place-items-center rounded-xl bg-white border border-stone-200 font-semibold text-[#023526] cursor-pointer"
                    >
                      −
                    </button>
                    <span className="min-w-[88px] text-center text-base font-semibold text-[#023526] tabular-nums">
                      {valetStaff} valets
                    </span>
                    <button
                      type="button"
                      onClick={() => setValetStaff(Math.min(25, valetStaff + 1))}
                      className="grid size-8 place-items-center rounded-xl bg-white border border-stone-200 font-semibold text-[#023526] cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600">
                    Roughly one valet for every 12–15 guest cars (~{valetStaff * 20} cars total).
                  </p>
                </div>
              </div>
            ) : (
              <div>
                <p className="text-[13px] font-semibold text-[#023526] mb-2.5">Vehicle Category</p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {vehicleTypes.map((v) => {
                    const active = selectedVehicle === v.type;
                    const Icon = VEHICLE_ICONS[v.type] || Car;
                    return (
                      <button
                        key={v.type}
                        type="button"
                        onClick={() => setSelectedVehicle(v.type)}
                        className={`cursor-pointer rounded-xl border px-3 py-2.5 text-left transition-all flex items-center gap-2.5 ${active
                          ? 'border-[#c5a880] bg-[#023526] text-[#f7f4ee] shadow-sm'
                          : 'border-stone-200 bg-[#faf8f5]/70 hover:bg-white hover:border-[#c5a880]'
                          }`}
                      >
                        <Icon className={`size-4 shrink-0 ${active ? 'text-[#e3cca8]' : 'text-[#9c7f56]'}`} />
                        <span className="min-w-0">
                          <span className="block text-[13px] font-semibold leading-tight truncate">
                            {v.type.split('/')[0].trim()}
                          </span>
                          <span className={`block text-[11px] leading-tight mt-0.5 ${active ? 'text-[#f7f4ee]/75' : 'text-slate-500'}`}>
                            {v.multiplier === 1 ? 'Standard' : `+${Math.round((v.multiplier - 1) * 100)}%`}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right 5 Cols: Deep Emerald Quote Card */}
          <div className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-3xl bg-[#023526] p-6 text-[#f7f4ee] shadow-elegant sm:p-9 lg:sticky lg:top-28 border border-[#c5a880]/25">
              <div className="absolute -top-24 -right-24 size-64 rounded-full bg-[#c5a880]/15 blur-3xl pointer-events-none" />
              <p className="eyebrow-label text-[#c5a880]">Your live quote</p>
              <h3 className="mt-2 text-xl sm:text-2xl font-semibold tracking-tight text-white">
                {activeQuote.title}
              </h3>

              <div className="mt-6 space-y-3 text-sm border-t border-white/15 pt-5">
                {serviceCategory === 'local' && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-[#f7f4ee]/75">
                        Base ({localFare.baseHours} hrs · {localTripType === 'one_way' ? 'One-Way' : 'Round Trip'})
                      </span>
                      <span className="font-semibold tabular-nums">₹{localFare.basePrice.toLocaleString('en-IN')}</span>
                    </div>
                    {localFare.durationCharge > 0 && (
                      <div className="flex justify-between">
                        <span className="text-[#f7f4ee]/75">Extra hours ({localFare.extraHours} hrs)</span>
                        <span className="font-semibold tabular-nums">₹{localFare.durationCharge.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    {localFare.vehicleExtra > 0 && (
                      <div className="flex justify-between">
                        <span className="text-[#f7f4ee]/75">{selectedVehicle} surcharge</span>
                        <span className="font-semibold tabular-nums">₹{localFare.vehicleExtra.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                  </>
                )}

                {serviceCategory === 'outstation' && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-[#f7f4ee]/75">Base package ({outstationFare.baseHours} hrs)</span>
                      <span className="font-semibold tabular-nums">₹{outstationFare.basePrice.toLocaleString('en-IN')}</span>
                    </div>
                    {outstationFare.durationCharge > 0 && (
                      <div className="flex justify-between">
                        <span className="text-[#f7f4ee]/75">Extra highway ({outstationFare.extraHours} hrs)</span>
                        <span className="font-semibold tabular-nums">₹{outstationFare.durationCharge.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    {outstationFare.vehicleExtra > 0 && (
                      <div className="flex justify-between">
                        <span className="text-[#f7f4ee]/75">{selectedVehicle} surcharge</span>
                        <span className="font-semibold tabular-nums">₹{outstationFare.vehicleExtra.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-[#f7f4ee]/75">Meals &amp; night stay</span>
                      <span className="font-semibold tabular-nums">
                        ₹{(outstationFare.foodAllowance + outstationFare.nightAllowance).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </>
                )}

                {serviceCategory === 'valet' && (
                  <div className="flex justify-between">
                    <span className="text-[#f7f4ee]/75">
                      {valetStaff} valets × {valetHours} hrs
                    </span>
                    <span className="font-semibold tabular-nums">₹{valetFare.baseAmount.toLocaleString('en-IN')}</span>
                  </div>
                )}
              </div>

              <div className="mt-4 space-y-2 border-t border-white/15 pt-4 text-sm">
                <div className="flex justify-between text-[#f7f4ee]/70">
                  <span>Subtotal</span>
                  <span className="tabular-nums">₹{activeQuote.subtotal.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-[#f7f4ee]/70">
                  <span>GST (18%)</span>
                  <span className="tabular-nums">₹{activeQuote.tax.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="mt-5 flex items-end justify-between gap-4 border-t border-[#c5a880]/40 pt-5">
                <span className="eyebrow-label text-[#c5a880]">Total</span>
                <span className="text-3xl sm:text-4xl font-semibold text-[#e3cca8] tabular-nums">
                  ₹{activeQuote.total.toLocaleString('en-IN')}
                </span>
              </div>

              <button
                type="button"
                onClick={handleBookEstimatedFare}
                className="group mt-7 w-full py-4 px-6 rounded-full bg-[#e3cca8] hover:bg-[#c5a880] text-[#023526] font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg"
              >
                <span>Book this fare</span>
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </button>
              <p className="mt-4 text-xs leading-relaxed text-[#f7f4ee]/55">
                Estimate only. Fuel, tolls and parking are paid by the customer; the final fare is
                confirmed by our dispatch desk.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

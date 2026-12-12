import { create } from 'zustand';
import { ValetPricingConfig, PricingRule, ValetParkingPricingTier } from '@/types';
import { initialValetPricing, initialPricingRules } from '@/data/mockData';

export type { ValetParkingPricingTier };

export interface TimePricingTier {
  hours: number;
  timeRange: string;
  customerPrice: number;
  driverPrice: number;
  chargeType?: string;
  distanceLimit?: number;
  perSecondChargeEnabled?: boolean;
  perSecondCharge?: number;
}

export interface ReturnVehicleOption {
  id: string;
  name: string;
  type: 'bus' | 'train' | 'cab' | 'auto' | 'bike' | 'owner_drop' | 'other';
  price: number;
  description?: string;
  isActive: boolean;
}

export const defaultReturnVehicles: ReturnVehicleOption[] = [
  {
    id: 'ret-bus',
    name: 'Public Bus (RTC / City Bus)',
    type: 'bus',
    price: 80,
    description: 'Driver returns via local transit or RTC bus service',
    isActive: true,
  },
  {
    id: 'ret-metro',
    name: 'Metro / Local Train',
    type: 'train',
    price: 60,
    description: 'Fast suburban transit or metro train token allowance',
    isActive: true,
  },
  {
    id: 'ret-auto',
    name: 'Auto Rickshaw (3-Wheeler)',
    type: 'auto',
    price: 150,
    description: 'Quick last-mile auto fare back to city center or hub',
    isActive: true,
  },
  {
    id: 'ret-cab',
    name: 'Cab / Taxi (Hatchback/Sedan)',
    type: 'cab',
    price: 350,
    description: 'Comfortable taxi return for driver',
    isActive: true,
  },
  {
    id: 'ret-bike',
    name: 'Bike Taxi (Rapido / Moto)',
    type: 'bike',
    price: 120,
    description: 'Single passenger fast bike ride back',
    isActive: true,
  },
  {
    id: 'ret-owner',
    name: 'Owner Return Drop-Off',
    type: 'owner_drop',
    price: 0,
    description: 'Vehicle owner personally drops or arranges free return for the driver',
    isActive: true,
  },
];

export const defaultLocalReturnVehicleList: string[] = [
  'Public Bus',
  'Metro / Local Train',
  'Auto Rickshaw',
  'Cab / Taxi',
  'Bike Taxi',
  'Owner Return Drop-Off',
];

export const defaultOutstationReturnVehicleList: string[] = [
  'Intercity Express Bus',
  'Express / Superfast Train',
  'Intercity Cab / Taxi',
  'Shared Intercity Cab',
  'Owner Outstation Return Drop-Off',
];

export interface LocalPricingTiers {
  one_way: {
    morningHours: TimePricingTier;
    nightHours: TimePricingTier;
    returnVehicles?: string[];
  };
  round_trip: {
    morningHours: TimePricingTier;
    nightHours: TimePricingTier;
  };
}

export interface OutstationPricingTiers {
  one_way: {
    day: number;
    customerPrice: number;
    driverPrice: number;
    note?: string;
    discountPercentage?: number;
    perSecondChargeEnabled?: boolean;
    perSecondCharge?: number;
    morningHours: TimePricingTier;
    nightHours: TimePricingTier;
    returnVehicles?: string[];
  };
  round_trip: {
    day: number;
    customerPrice: number;
    driverPrice: number;
    note?: string;
    discountPercentage?: number;
    perSecondChargeEnabled?: boolean;
    perSecondCharge?: number;
    morningHours: TimePricingTier;
    nightHours: TimePricingTier;
  };
}

export interface PermanentJobTier {
  id: string;
  totalHours: number;
  monthlySalary: number;
  status: "Active" | "Inactive";
  createdAt: string;
}

export const defaultPermanentJobTiers: PermanentJobTier[] = [
  { id: "PJT-1", totalHours: 6, monthlySalary: 16000, status: "Active", createdAt: "2026-11-07" },
  { id: "PJT-2", totalHours: 7, monthlySalary: 19000, status: "Active", createdAt: "2026-11-07" },
  { id: "PJT-3", totalHours: 8, monthlySalary: 22000, status: "Active", createdAt: "2026-11-08" },
  { id: "PJT-4", totalHours: 9, monthlySalary: 25000, status: "Active", createdAt: "2026-11-08" },
  { id: "PJT-5", totalHours: 10, monthlySalary: 28000, status: "Active", createdAt: "2026-11-09" },
  { id: "PJT-6", totalHours: 11, monthlySalary: 31000, status: "Active", createdAt: "2026-11-09" },
  { id: "PJT-7", totalHours: 12, monthlySalary: 35000, status: "Active", createdAt: "2026-11-10" },
  { id: "PJT-8", totalHours: 14, monthlySalary: 40000, status: "Active", createdAt: "2026-11-10" },
];
export interface DriverPricingData {
  _id?: string;
  id?: string;
  local: LocalPricingTiers;
  outstation: OutstationPricingTiers;
  permanentJobs?: PermanentJobTier[];
  valletparking?: ValetParkingPricingTier;
  createdAt?: string;
  updatedAt?: string;
}

export const defaultDriverPricingData: DriverPricingData = {
  local: {
    one_way: {
      morningHours: {
        hours: 4,
        timeRange: '06:00-18:00',
        customerPrice: 400,
        driverPrice: 320,
      },
      nightHours: {
        hours: 4,
        timeRange: '18:00-06:00',
        customerPrice: 500,
        driverPrice: 400,
      },
      returnVehicles: defaultLocalReturnVehicleList,
    },
    round_trip: {
      morningHours: {
        hours: 8,
        timeRange: '06:00-18:00',
        customerPrice: 800,
        driverPrice: 650,
      },
      nightHours: {
        hours: 8,
        timeRange: '18:00-06:00',
        customerPrice: 950,
        driverPrice: 780,
      },
    },
  },
  outstation: {
    one_way: {
      day: 1,
      customerPrice: 1500,
      driverPrice: 1200,
      morningHours: {
        hours: 12,
        timeRange: '06:00-18:00',
        customerPrice: 1500,
        driverPrice: 1200,
      },
      nightHours: {
        hours: 12,
        timeRange: '18:00-06:00',
        customerPrice: 1800,
        driverPrice: 1450,
      },
      returnVehicles: defaultOutstationReturnVehicleList,
    },
    round_trip: {
      day: 1,
      customerPrice: 2000,
      driverPrice: 1600,
      morningHours: {
        hours: 12,
        timeRange: '06:00-18:00',
        customerPrice: 2000,
        driverPrice: 1600,
      },
      nightHours: {
        hours: 12,
        timeRange: '18:00-06:00',
        customerPrice: 2400,
        driverPrice: 1950,
      },
    },
  },
  permanentJobs: defaultPermanentJobTiers,
  valletparking: {
    person: 1,
    hours: 4,
    customerprice: 600,
    driverprice: 480,
  },
};

interface PricingStoreState {
  driverPricing: DriverPricingData | null;
  pricingList: DriverPricingData[];
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;

  valetPricing: ValetPricingConfig;
  pricingRules: PricingRule[];

  // Actions
  fetchDriverPricing: () => Promise<void>;
  saveDriverPricing: (
    payload: DriverPricingData
  ) => Promise<{ success: boolean; message?: string; error?: string }>;
  saveValetParkingTier: (
    valletparking: ValetParkingPricingTier
  ) => Promise<{ success: boolean; message?: string; error?: string }>;
  updateValetPricing: (config: ValetPricingConfig) => void;
  addPricingRule: (rule: Omit<PricingRule, 'id'>) => void;
  togglePricingRuleStatus: (id: string) => void;
  clearError: () => void;
}

export const usePricingStore = create<PricingStoreState>((set, get) => ({
  driverPricing: defaultDriverPricingData,
  pricingList: [],
  isLoading: false,
  isSaving: false,
  error: null,

  valetPricing: initialValetPricing,
  pricingRules: initialPricingRules,

  clearError: () => set({ error: null }),

  fetchDriverPricing: async () => {
    set({ isLoading: true, error: null });
    try {
      const token =
        typeof window !== 'undefined'
          ? localStorage.getItem('token') ||
            localStorage.getItem('admin_token') ||
            document.cookie.split('; ').find((r) => r.startsWith('admin_token=') || r.startsWith('token='))?.split('=')[1]
          : null;

      const res = await fetch('/api/admin/driver-pricing', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      const json = await res.json();

      if (res.ok && json.success) {
        const list: DriverPricingData[] = Array.isArray(json.data)
          ? json.data
          : json.data
          ? [json.data]
          : [];
        const current = list.length > 0 ? list[0] : defaultDriverPricingData;

        // Ensure valletparking fallback if not yet configured in DB
        if (!current.permanentJobs || current.permanentJobs.length === 0) {
            current.permanentJobs = defaultPermanentJobTiers;
          }

          if (!current.valletparking) {
          current.valletparking = defaultDriverPricingData.valletparking;
        }

        const normalizeVehicles = (arr: any[] | undefined, fallback: string[]): string[] => {
          if (!arr || !Array.isArray(arr) || arr.length === 0) return fallback;
          return arr
            .map((item) => (typeof item === 'string' ? item : item?.name || ''))
            .filter((s) => typeof s === 'string' && s.trim().length > 0);
        };

        if (current.local && current.local.one_way) {
          current.local.one_way.returnVehicles = normalizeVehicles(
            current.local.one_way.returnVehicles,
            defaultLocalReturnVehicleList
          );
        }

        if (current.outstation && current.outstation.one_way) {
          current.outstation.one_way.returnVehicles = normalizeVehicles(
            current.outstation.one_way.returnVehicles,
            defaultOutstationReturnVehicleList
          );
        }

        set({
          driverPricing: current,
          pricingList: list,
          isLoading: false,
        });
      } else {
        set({
          error: json.message || 'Failed to fetch driver pricing configuration.',
          isLoading: false,
        });
      }
    } catch (err: any) {
      console.error('Error fetching driver pricing in usePricingStore:', err);
      set({
        error: err.message || 'Network error while fetching driver pricing.',
        isLoading: false,
      });
    }
  },

  saveDriverPricing: async (payload: DriverPricingData) => {
    set({ isSaving: true, error: null });
    try {
      const token =
        typeof window !== 'undefined'
          ? localStorage.getItem('token') ||
            localStorage.getItem('admin_token') ||
            document.cookie.split('; ').find((r) => r.startsWith('admin_token=') || r.startsWith('token='))?.split('=')[1]
          : null;

      const res = await fetch('/api/admin/driver-pricing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json();

      if (res.ok && json.success) {
        const savedData = json.data || payload;
        set({
          driverPricing: savedData,
          isSaving: false,
        });
        return {
          success: true,
          message: json.message || 'Driver pricing saved successfully.',
        };
      } else {
        set({
          error: json.message || 'Failed to save driver pricing.',
          isSaving: false,
        });
        return {
          success: false,
          error: json.message || 'Failed to save driver pricing.',
        };
      }
    } catch (err: any) {
      console.error('Error saving driver pricing in usePricingStore:', err);
      set({
        error: err.message || 'Network error while saving driver pricing.',
        isSaving: false,
      });
      return {
        success: false,
        error: err.message || 'Network error while saving driver pricing.',
      };
    }
  },

  saveValetParkingTier: async (valletparking: ValetParkingPricingTier) => {
    const current = get().driverPricing || defaultDriverPricingData;
    const payload: DriverPricingData = {
      ...current,
      valletparking,
    };
    return get().saveDriverPricing(payload);
  },

  updateValetPricing: (config) => set({ valetPricing: config }),

  addPricingRule: (ruleData) =>
    set((state) => ({
      pricingRules: [...state.pricingRules, { ...ruleData, id: `rule-${Date.now()}` }],
    })),

  togglePricingRuleStatus: (id) =>
    set((state) => ({
      pricingRules: state.pricingRules.map((r) =>
        r.id === id ? { ...r, status: r.status === 'Active' ? 'Inactive' : 'Active' } : r
      ),
    })),
}));

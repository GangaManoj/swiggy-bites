import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  BiteFilterState,
  CampusInfo,
  CartState,
  CustomerProfile,
  CustomisationSchema,
  RankedBiteItem,
  SelectedCustomisation,
} from '../types';
import { api } from '../services/api';

const DEFAULT_FILTERS: BiteFilterState = {
  maxBudget: null,
  maxEta: null,
  dietary: null,
  proteinMode: false,
  lateNight: false,
  examNight: false,
  matchNight: false,
  sweetMode: false,
  trendingOnly: false,
  searchQuery: '',
  competitionPreset: false,
};

interface PendingCustomisationDish {
  dish_id: string;
  dish_name: string;
  price: number;
  dietary_type: string;
  customisation_schema: CustomisationSchema;
  bite_id?: string;
  restaurant_id?: string;
}

interface PendingConflict {
  dishId: string;
  quantity: number;
  selectedOptions: SelectedCustomisation[];
  currentRestaurantName: string;
  newRestaurantName: string;
  biteId?: string;
  restaurantId?: string;
}

interface AppContextValue {
  sessionId: string;
  customerId: string;
  campusId: string;
  customers: CustomerProfile[];
  campuses: CampusInfo[];
  simulatedHour: number;
  occasion: string;
  muted: boolean;
  setMuted: (m: boolean) => void;
  discoveryMode: 'bites' | 'traditional';
  setDiscoveryMode: (m: 'bites' | 'traditional') => void;
  filters: BiteFilterState;
  setFilters: React.Dispatch<React.SetStateAction<BiteFilterState>>;
  resetFilters: () => void;
  activeBiteIndex: number;
  setActiveBiteIndex: (idx: number) => void;
  activeBitesTab: 'for_you' | 'trending';
  setActiveBitesTab: (t: 'for_you' | 'trending') => void;
  cart: CartState | null;
  refreshCart: () => Promise<void>;
  handleAddToCart: (params: {
    dishId: string;
    dishName: string;
    price: number;
    dietaryType: string;
    requiresCustomisation?: boolean;
    customisationSchema?: CustomisationSchema | null;
    selectedOptions?: SelectedCustomisation[];
    quantity?: number;
    biteId?: string;
    restaurantId?: string;
    modeOverride?: 'bites' | 'traditional';
  }) => Promise<boolean>;
  updateCartQty: (cartItemId: string, quantity: number) => Promise<void>;
  clearCart: () => Promise<void>;
  switchCustomer: (id: string) => void;
  switchCampus: (id: string) => void;
  setSimulation: (hour: number, occasion: string) => Promise<void>;
  triggerCompetitionDemo: () => Promise<void>;
  resetSession: () => void;
  logEvent: (
    eventType: string,
    extra?: { dish_id?: string; bite_id?: string; restaurant_id?: string; mode?: 'bites' | 'traditional'; metadata?: Record<string, any> }
  ) => void;
  markDiscoveryEntered: (mode: 'bites' | 'traditional') => void;
  toast: string | null;
  showToast: (msg: string) => void;
  pendingCustomisation: PendingCustomisationDish | null;
  setPendingCustomisation: (d: PendingCustomisationDish | null) => void;
  pendingConflict: PendingConflict | null;
  setPendingConflict: (c: PendingConflict | null) => void;
  confirmReplaceCart: () => Promise<void>;
  dataVersion: number;
  bumpDataVersion: () => void;
  activeFeedItems: RankedBiteItem[];
  setActiveFeedItems: (items: RankedBiteItem[]) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function getOrCreateSessionId(): string {
  const existing = localStorage.getItem('swiggy_bites_session_id');
  if (existing) return existing;
  const fresh = `SES_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  localStorage.setItem('swiggy_bites_session_id', fresh);
  return fresh;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [sessionId, setSessionId] = useState<string>(() => getOrCreateSessionId());
  const [customerId, setCustomerId] = useState<string>('CUST_ARJUN');
  const [campusId, setCampusId] = useState<string>('CAMP01');
  const [customers, setCustomers] = useState<CustomerProfile[]>([]);
  const [campuses, setCampuses] = useState<CampusInfo[]>([]);
  const [simulatedHour, setSimulatedHour] = useState<number>(23);
  const [occasion, setOccasion] = useState<string>('Late Night');
  const [muted, setMutedState] = useState<boolean>(() => localStorage.getItem('swiggy_bites_muted') !== 'false');
  const [discoveryMode, setDiscoveryMode] = useState<'bites' | 'traditional'>('bites');
  const [filters, setFilters] = useState<BiteFilterState>(DEFAULT_FILTERS);
  const [activeBiteIndex, setActiveBiteIndex] = useState<number>(0);
  const [activeBitesTab, setActiveBitesTab] = useState<'for_you' | 'trending'>('for_you');
  const [cart, setCart] = useState<CartState | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [pendingCustomisation, setPendingCustomisation] = useState<PendingCustomisationDish | null>(null);
  const [pendingConflict, setPendingConflict] = useState<PendingConflict | null>(null);
  const [dataVersion, setDataVersion] = useState<number>(1);
  const [activeFeedItems, setActiveFeedItems] = useState<RankedBiteItem[]>([]);

  const enteredModesRef = useRef<Set<string>>(new Set());
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const setMuted = useCallback((m: boolean) => {
    setMutedState(m);
    localStorage.setItem('swiggy_bites_muted', m ? 'true' : 'false');
  }, []);

  const loadDirectory = useCallback(async () => {
    try {
      const res = await api.getCustomers();
      setCustomers(res.customers);
      setCampuses(res.campuses);
      setSimulatedHour(res.simulation.simulatedHour);
      setOccasion(res.simulation.occasion);
    } catch (e) {
      console.error('Failed loading customers/campuses', e);
    }
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const c = await api.getCart(sessionId, customerId, campusId);
      setCart(c);
    } catch (e) {
      console.error('Failed loading cart', e);
    }
  }, [sessionId, customerId, campusId]);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory, dataVersion]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const logEvent = useCallback(
    (
      eventType: string,
      extra?: {
        dish_id?: string;
        bite_id?: string;
        restaurant_id?: string;
        mode?: 'bites' | 'traditional';
        metadata?: Record<string, any>;
      }
    ) => {
      const mode = extra?.mode ?? discoveryMode;
      api
        .logEvent({
          session_id: sessionId,
          customer_id: customerId,
          dish_id: extra?.dish_id,
          bite_id: extra?.bite_id,
          restaurant_id: extra?.restaurant_id,
          event_type: eventType,
          discovery_mode: mode,
          active_filters: JSON.stringify(filters),
          metadata: extra?.metadata,
        })
        .catch(() => {});
    },
    [sessionId, customerId, discoveryMode, filters]
  );

  const markDiscoveryEntered = useCallback(
    (mode: 'bites' | 'traditional') => {
      setDiscoveryMode(mode);
      const key = `${sessionId}:${mode}`;
      if (!enteredModesRef.current.has(key)) {
        enteredModesRef.current.add(key);
        api
          .logEvent({
            session_id: sessionId,
            customer_id: customerId,
            event_type: mode === 'bites' ? 'bites_opened' : 'discovery_entered',
            discovery_mode: mode,
            active_filters: JSON.stringify(filters),
          })
          .catch(() => {});
      }
    },
    [sessionId, customerId, filters]
  );

  const handleAddToCart: AppContextValue['handleAddToCart'] = useCallback(
    async (params) => {
      const mode = params.modeOverride ?? discoveryMode;
      if (params.requiresCustomisation && params.customisationSchema && (!params.selectedOptions || params.selectedOptions.length === 0)) {
        logEvent('customisation_opened', {
          dish_id: params.dishId,
          bite_id: params.biteId,
          restaurant_id: params.restaurantId,
          mode,
        });
        setPendingCustomisation({
          dish_id: params.dishId,
          dish_name: params.dishName,
          price: params.price,
          dietary_type: params.dietaryType,
          customisation_schema: params.customisationSchema,
          bite_id: params.biteId,
          restaurant_id: params.restaurantId,
        });
        return false;
      }

      try {
        const updated = await api.addToCart({
          sessionId,
          dishId: params.dishId,
          quantity: params.quantity ?? 1,
          selectedOptions: params.selectedOptions ?? [],
          replaceCart: false,
          customerId,
          campusId,
        });
        setCart(updated);
        logEvent('cart_add', {
          dish_id: params.dishId,
          bite_id: params.biteId,
          restaurant_id: params.restaurantId,
          mode,
        });
        showToast(`Added ${params.dishName} to cart`);
        return true;
      } catch (err: any) {
        if (err?.status === 409 && err?.data?.conflict) {
          setPendingConflict({
            dishId: params.dishId,
            quantity: params.quantity ?? 1,
            selectedOptions: params.selectedOptions ?? [],
            currentRestaurantName: err.data.current_restaurant_name,
            newRestaurantName: err.data.new_restaurant_name,
            biteId: params.biteId,
            restaurantId: params.restaurantId,
          });
          return false;
        }
        showToast(err?.message || 'Could not add item');
        return false;
      }
    },
    [sessionId, customerId, campusId, discoveryMode, logEvent, showToast]
  );

  const confirmReplaceCart = useCallback(async () => {
    if (!pendingConflict) return;
    try {
      const updated = await api.addToCart({
        sessionId,
        dishId: pendingConflict.dishId,
        quantity: pendingConflict.quantity,
        selectedOptions: pendingConflict.selectedOptions,
        replaceCart: true,
        customerId,
        campusId,
      });
      setCart(updated);
      logEvent('cart_add', {
        dish_id: pendingConflict.dishId,
        bite_id: pendingConflict.biteId,
        restaurant_id: pendingConflict.restaurantId,
      });
      showToast('Cart updated with new restaurant item');
      setPendingConflict(null);
    } catch (err: any) {
      showToast(err?.message || 'Failed to replace cart');
    }
  }, [pendingConflict, sessionId, customerId, campusId, logEvent, showToast]);

  const updateCartQty = useCallback(
    async (cartItemId: string, quantity: number) => {
      const updated = await api.updateCartQty(cartItemId, { sessionId, quantity, customerId, campusId });
      setCart(updated);
      if (quantity === 0) {
        logEvent('cart_remove');
      }
    },
    [sessionId, customerId, campusId, logEvent]
  );

  const clearCart = useCallback(async () => {
    const updated = await api.clearCart(sessionId, customerId, campusId);
    setCart(updated);
  }, [sessionId, customerId, campusId]);

  const switchCustomer = useCallback((id: string) => {
    setCustomerId(id);
    setActiveBiteIndex(0);
    setFilters((prev) => ({ ...prev, competitionPreset: false }));
  }, []);

  const switchCampus = useCallback((id: string) => {
    setCampusId(id);
    setActiveBiteIndex(0);
  }, []);

  const setSimulation = useCallback(async (hour: number, occ: string) => {
    setSimulatedHour(hour);
    setOccasion(occ);
    await api.updateSimulation(hour, occ);
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setActiveBiteIndex(0);
  }, []);

  const resetSession = useCallback(() => {
    const fresh = `SES_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    localStorage.setItem('swiggy_bites_session_id', fresh);
    enteredModesRef.current.clear();
    setSessionId(fresh);
    setActiveBiteIndex(0);
    showToast('Measurement session reset');
  }, [showToast]);

  const triggerCompetitionDemo = useCallback(async () => {
    const fresh = `SES_DEMO_${Date.now()}`;
    localStorage.setItem('swiggy_bites_session_id', fresh);
    enteredModesRef.current.clear();
    setSessionId(fresh);
    const preset = await api.activateCompetitionPreset(fresh);
    setCustomerId(preset.customerId);
    setCampusId(preset.campusId);
    setSimulatedHour(preset.simulatedHour);
    setOccasion(preset.occasion);
    setActiveBitesTab('for_you');
    setActiveBiteIndex(0);
    setFilters({
      ...DEFAULT_FILTERS,
      maxBudget: preset.maxBudget,
      maxEta: preset.maxEta,
      lateNight: true,
      competitionPreset: true,
    });
    showToast('Competition Demo Preset active: Arjun · 11:24 PM · ₹150 · ≤25m');
  }, [showToast]);

  const bumpDataVersion = useCallback(() => setDataVersion((v) => v + 1), []);

  return (
    <AppContext.Provider
      value={{
        sessionId,
        customerId,
        campusId,
        customers,
        campuses,
        simulatedHour,
        occasion,
        muted,
        setMuted,
        discoveryMode,
        setDiscoveryMode,
        filters,
        setFilters,
        resetFilters,
        activeBiteIndex,
        setActiveBiteIndex,
        activeBitesTab,
        setActiveBitesTab,
        cart,
        refreshCart,
        handleAddToCart,
        updateCartQty,
        clearCart,
        switchCustomer,
        switchCampus,
        setSimulation,
        triggerCompetitionDemo,
        resetSession,
        logEvent,
        markDiscoveryEntered,
        toast,
        showToast,
        pendingCustomisation,
        setPendingCustomisation,
        pendingConflict,
        setPendingConflict,
        confirmReplaceCart,
        dataVersion,
        bumpDataVersion,
        activeFeedItems,
        setActiveFeedItems,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_BRAND, applyBrandToDocument } from '../config/brand.js';
import itemsRaw from '../../data/items.json';
import regionRulesRaw from '../../data/regionRules.json';
import scenariosRaw from '../../data/scenarios.json';
import {
  DEMO_DONATION_NEEDS,
  DEMO_MARKETPLACE_LISTINGS,
  INITIAL_PICKUP_SCHEDULES,
} from '../data/demoData';
import type {
  AppNotification,
  BrandConfig,
  DonationNeed,
  DonationOffer,
  MarketplaceListing,
  MissedPickupReport,
  NavSection,
  PickupSchedule,
  SavedPassportEntry,
  Scenario,
  ShopProduct,
  SpecialPickupRequest,
  ThemeMode,
  ToastMessage,
  UserProfile,
  WasteItem,
} from '../types';
import { readJson, safeGetItem, safeSetItem, writeJson } from '../utils/storage';

export type AtmosphereId = 'botanical' | 'fjord' | 'citrus' | 'lavender';
const VALID_ATMOSPHERES: readonly AtmosphereId[] = ['botanical', 'fjord', 'citrus', 'lavender'];

export interface RegionRule {
  id: string;
  name: string;
  country: string;
  municipalityUrl: string;
  municipalityLabel: string;
  notes: string;
  streams: Record<
    string,
    { binColorName: string; accepted: string; pizzaBoxRule: string }
  >;
}

interface AppContextValue {
  activeSection: NavSection;
  setActiveSection: (s: NavSection) => void;
  navPrefillQuery: string;
  setNavPrefillQuery: (q: string) => void;
  jumpToSearch: (query: string) => void;

  brand: BrandConfig;
  updateBrand: (next: Partial<BrandConfig>) => void;
  resetBrand: () => void;

  themeMode: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  setThemeMode: (mode: ThemeMode) => void;
  atmosphere: AtmosphereId;
  setAtmosphere: (id: AtmosphereId) => void;

  calmMode: boolean;
  setCalmMode: (v: boolean) => void;
  soundEnabled: boolean;
  setSoundEnabled: (v: boolean) => void;
  hapticsEnabled: boolean;
  setHapticsEnabled: (v: boolean) => void;

  profile: UserProfile;
  updateProfile: (next: Partial<UserProfile>) => void;
  showOnboarding: boolean;
  setShowOnboarding: (v: boolean) => void;

  itemsDb: WasteItem[];
  regionRules: RegionRule[];
  activeRegion: RegionRule;
  regionDisclaimer: string;
  scenarios: Scenario[];

  serverConfig: {
    maxUploadMb: number;
    maxFilesPerScan: number;
    aiConnected: boolean;
    databaseConnected: boolean;
    paymentsConnected: boolean;
  };

  passport: SavedPassportEntry[];
  addToPassport: (entry: Omit<SavedPassportEntry, 'id' | 'date'>) => void;
  savedIdeas: string[];
  toggleSavedIdea: (id: string) => void;

  schedules: PickupSchedule[];
  addSchedule: (s: Omit<PickupSchedule, 'id'>) => void;
  updateSchedule: (id: string, patch: Partial<PickupSchedule>) => void;
  deleteSchedule: (id: string) => void;
  skipScheduleDate: (id: string, dateIso: string) => void;
  missedReports: MissedPickupReport[];
  reportMissedPickup: (scheduleLabel: string, date: string, note: string) => void;
  specialRequests: SpecialPickupRequest[];
  requestSpecialPickup: (type: 'bulk' | 'ewaste', itemSummary: string, preferredDate: string) => void;

  donationNeeds: DonationNeed[];
  donationOffers: DonationOffer[];
  addDonationOffer: (offer: Omit<DonationOffer, 'id' | 'createdAt' | 'status'>) => void;
  advanceDonationStatus: (id: string) => void;

  marketplace: MarketplaceListing[];
  addMarketplaceListing: (item: Omit<MarketplaceListing, 'id' | 'createdAt' | 'status' | 'isMine'>) => void;
  deleteMarketplaceListing: (id: string) => void;
  updateMarketplaceStatus: (id: string, status: MarketplaceListing['status']) => void;

  cart: Array<{ product: ShopProduct; qty: number }>;
  addToCart: (product: ShopProduct) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;

  ecoScore: number;
  streakDays: number;
  sortedCount: number;
  reusedCount: number;
  donatedCount: number;
  divertedKg: number;
  addDivertedKg: (kg: number) => void;

  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  notifications: AppNotification[];
  markAllNotificationsRead: () => void;
  toasts: ToastMessage[];
  pushToast: (t: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  playSoftSound: (kind?: 'success' | 'tap') => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const DEFAULT_PROFILE: UserProfile = {
  name: 'Guest Explorer',
  role: 'owner',
  country: 'International',
  city: 'Your neighborhood',
  postcode: '',
  regionId: 'general',
  householdType: 'home',
  goals: ['sort', 'reuse', 'donate'],
  onboardingDone: false,
  municipalityUrl: '',
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [navPrefillQuery, setNavPrefillQuery] = useState('');
  const [brand, setBrand] = useState<BrandConfig>(() =>
    readJson<BrandConfig>('reloop_brand', DEFAULT_BRAND)
  );
  const [themeMode, setThemeMode] = useState<ThemeMode>(() =>
    readJson<ThemeMode>('reloop_theme', 'system')
  );
  const [atmosphere, setAtmosphere] = useState<AtmosphereId>(() => {
    const saved = safeGetItem('reloop_atmosphere');
    return saved && VALID_ATMOSPHERES.includes(saved as AtmosphereId)
      ? (saved as AtmosphereId)
      : 'botanical';
  });
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );
  const [calmMode, setCalmMode] = useState<boolean>(() =>
    readJson<boolean>('reloop_calm', false)
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() =>
    readJson<boolean>('reloop_sound', false)
  );
  const [hapticsEnabled, setHapticsEnabled] = useState<boolean>(() =>
    readJson<boolean>('reloop_haptics', false)
  );

  const [profile, setProfile] = useState<UserProfile>(() =>
    readJson<UserProfile>('reloop_profile', DEFAULT_PROFILE)
  );
  const [showOnboarding, setShowOnboarding] = useState(false);

  const [serverConfig, setServerConfig] = useState({
    maxUploadMb: 15,
    maxFilesPerScan: 4,
    aiConnected: false,
    databaseConnected: false,
    paymentsConnected: false,
  });

  const [passport, setPassport] = useState<SavedPassportEntry[]>(() =>
    readJson<SavedPassportEntry[]>('reloop_passport', [
      { id: 'pp-1', name: 'Clean glass bottle', stream: 'Recyclable', date: '2026-12-17', source: 'search', note: 'Demo entry' },
      { id: 'pp-2', name: 'Banana peel', stream: 'Organic', date: '2026-12-17', source: 'search', note: 'Demo entry' },
      { id: 'pp-3', name: 'AA battery', stream: 'Hazardous', date: '2026-12-18', source: 'scan', note: 'Demo entry' },
    ])
  );
  const [savedIdeas, setSavedIdeas] = useState<string[]>(() =>
    readJson<string[]>('reloop_saved_ideas', ['ri-1'])
  );

  const [schedules, setSchedules] = useState<PickupSchedule[]>(() =>
    readJson<PickupSchedule[]>('reloop_schedules', INITIAL_PICKUP_SCHEDULES)
  );
  const [missedReports, setMissedReports] = useState<MissedPickupReport[]>(() =>
    readJson<MissedPickupReport[]>('reloop_missed', [])
  );
  const [specialRequests, setSpecialRequests] = useState<SpecialPickupRequest[]>(() =>
    readJson<SpecialPickupRequest[]>('reloop_special_pickups', [])
  );

  const [donationNeeds] = useState<DonationNeed[]>(DEMO_DONATION_NEEDS);
  const [donationOffers, setDonationOffers] = useState<DonationOffer[]>(() =>
    readJson<DonationOffer[]>('reloop_donation_offers', [
      {
        id: 'do-1',
        title: 'Clean winter jacket (Size M)',
        category: 'Clothes',
        condition: 'Gently worn, washed',
        handover: 'drop-off',
        status: 'Matched',
        recipientName: 'Harborview Family Shelter',
        createdAt: '2 days ago',
        note: 'Demo donation record',
      },
    ])
  );

  const [marketplace, setMarketplace] = useState<MarketplaceListing[]>(() =>
    readJson<MarketplaceListing[]>('reloop_marketplace', DEMO_MARKETPLACE_LISTINGS)
  );

  const [cart, setCart] = useState<Array<{ product: ShopProduct; qty: number }>>([]);
  const [divertedKg, setDivertedKg] = useState<number>(() =>
    readJson<number>('reloop_diverted_kg', 4.5)
  );

  const [commandOpen, setCommandOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([
    {
      id: 'nt-1',
      title: 'Put out recycling tonight',
      body: 'Demo reminder: your weekly Recyclable collection is scheduled tomorrow morning.',
      time: 'Today · 19:00',
      read: false,
      demo: true,
    },
    {
      id: 'nt-2',
      title: 'Donation match update',
      body: 'Demo notice: Harborview Family Shelter matched your winter jacket listing.',
      time: 'Yesterday',
      read: false,
      demo: true,
    },
  ]);

  const itemsDb = useMemo(() => itemsRaw as WasteItem[], []);
  const regionRules = useMemo(
    () => (regionRulesRaw as { regions: RegionRule[] }).regions,
    []
  );
  const regionDisclaimer = (regionRulesRaw as { disclaimer: string }).disclaimer;
  const scenarios = useMemo(() => scenariosRaw as Scenario[], []);

  const activeRegion = useMemo(
    () =>
      regionRules.find((r) => r.id === profile.regionId) ||
      regionRules[0],
    [regionRules, profile.regionId]
  );

  useEffect(() => {
    fetch('/api/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((cfg) => {
        if (cfg && typeof cfg.maxUploadMb === 'number') {
          setServerConfig(cfg);
        }
      })
      .catch(() => {
        // Offline or unreachable — keep safe offline defaults
      });
  }, []);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    themeMode === 'system' ? (systemDark ? 'dark' : 'light') : themeMode;

  useEffect(() => {
    document.documentElement.classList.toggle('dark', resolvedTheme === 'dark');
    writeJson('reloop_theme', themeMode);
  }, [resolvedTheme, themeMode]);

  useEffect(() => {
    if (atmosphere === 'botanical') {
      document.documentElement.removeAttribute('data-atmosphere');
    } else {
      document.documentElement.setAttribute('data-atmosphere', atmosphere);
    }
    safeSetItem('reloop_atmosphere', atmosphere);
  }, [atmosphere]);

  useEffect(() => {
    document.documentElement.classList.toggle('calm-mode', calmMode);
    writeJson('reloop_calm', calmMode);
  }, [calmMode]);

  useEffect(() => {
    applyBrandToDocument(brand);
    writeJson('reloop_brand', brand);
  }, [brand]);

  useEffect(() => {
    writeJson('reloop_sound', soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    writeJson('reloop_haptics', hapticsEnabled);
  }, [hapticsEnabled]);

  useEffect(() => {
    writeJson('reloop_profile', profile);
  }, [profile]);

  useEffect(() => {
    writeJson('reloop_passport', passport);
  }, [passport]);

  useEffect(() => {
    writeJson('reloop_saved_ideas', savedIdeas);
  }, [savedIdeas]);

  useEffect(() => {
    writeJson('reloop_schedules', schedules);
  }, [schedules]);

  useEffect(() => {
    writeJson('reloop_missed', missedReports);
  }, [missedReports]);

  useEffect(() => {
    writeJson('reloop_special_pickups', specialRequests);
  }, [specialRequests]);

  useEffect(() => {
    writeJson('reloop_donation_offers', donationOffers);
  }, [donationOffers]);

  useEffect(() => {
    writeJson('reloop_marketplace', marketplace);
  }, [marketplace]);

  useEffect(() => {
    writeJson('reloop_diverted_kg', divertedKg);
  }, [divertedKg]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (t: Omit<ToastMessage, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { ...t, id }]);
      setTimeout(() => dismissToast(id), 4200);
    },
    [dismissToast]
  );

  const playSoftSound = useCallback(
    (kind: 'success' | 'tap' = 'tap') => {
      if (hapticsEnabled && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(kind === 'success' ? [18, 30, 18] : 10);
        } catch {
          // ignore
        }
      }
      if (!soundEnabled || typeof window === 'undefined') return;
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = kind === 'success' ? 587 : 420;
        gain.gain.value = 0.04;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.12);
      } catch {
        // ignore audio errors
      }
    },
    [soundEnabled, hapticsEnabled]
  );

  const updateBrand = useCallback((next: Partial<BrandConfig>) => {
    setBrand((prev) => ({ ...prev, ...next }));
  }, []);

  const resetBrand = useCallback(() => {
    setBrand(DEFAULT_BRAND);
  }, []);

  const updateProfile = useCallback((next: Partial<UserProfile>) => {
    setProfile((prev) => ({ ...prev, ...next }));
  }, []);

  const jumpToSearch = useCallback((query: string) => {
    setNavPrefillQuery(query);
    setActiveSection('smart-sort');
  }, []);

  const addToPassport = useCallback(
    (entry: Omit<SavedPassportEntry, 'id' | 'date'>) => {
      const next: SavedPassportEntry = {
        ...entry,
        id: `pp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        date: new Date().toISOString().slice(0, 10),
      };
      setPassport((prev) => [next, ...prev]);
      playSoftSound('success');
      pushToast({ title: 'Saved to Waste Passport', description: `${entry.name} (${entry.stream})`, tone: 'success' });
    },
    [playSoftSound, pushToast]
  );

  const toggleSavedIdea = useCallback(
    (id: string) => {
      setSavedIdeas((prev) =>
        prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
      );
      playSoftSound('tap');
    },
    [playSoftSound]
  );

  const addSchedule = useCallback((s: Omit<PickupSchedule, 'id'>) => {
    setSchedules((prev) => [...prev, { ...s, id: `pk-${Date.now()}` }]);
    pushToast({ title: 'Pickup schedule added', description: `${s.stream} reminder ready (local demo).`, tone: 'success' });
  }, [pushToast]);

  const updateSchedule = useCallback((id: string, patch: Partial<PickupSchedule>) => {
    setSchedules((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }, []);

  const deleteSchedule = useCallback((id: string) => {
    setSchedules((prev) => prev.filter((s) => s.id !== id));
    pushToast({ title: 'Schedule removed', tone: 'info' });
  }, [pushToast]);

  const skipScheduleDate = useCallback((id: string, dateIso: string) => {
    setSchedules((prev) =>
      prev.map((s) =>
        s.id === id
          ? {
              ...s,
              skippedDates: s.skippedDates.includes(dateIso)
                ? s.skippedDates.filter((d) => d !== dateIso)
                : [...s.skippedDates, dateIso],
            }
          : s
      )
    );
    pushToast({ title: 'Updated pickup date', description: `Toggled skip for ${dateIso}.`, tone: 'info' });
  }, [pushToast]);

  const reportMissedPickup = useCallback((scheduleLabel: string, date: string, note: string) => {
    const rec: MissedPickupReport = {
      id: `ms-${Date.now()}`,
      scheduleLabel,
      date,
      note,
      createdAt: new Date().toISOString(),
    };
    setMissedReports((prev) => [rec, ...prev]);
    pushToast({ title: 'Missed pickup recorded', description: 'Shareable local demo record created.', tone: 'warning' });
  }, [pushToast]);

  const requestSpecialPickup = useCallback((type: 'bulk' | 'ewaste', itemSummary: string, preferredDate: string) => {
    const rec: SpecialPickupRequest = {
      id: `sp-${Date.now()}`,
      type,
      itemSummary,
      preferredDate,
      status: 'Requested (Demo)',
      createdAt: new Date().toISOString(),
    };
    setSpecialRequests((prev) => [rec, ...prev]);
    pushToast({ title: 'Special pickup requested (Demo)', description: `${type === 'ewaste' ? 'E-waste' : 'Bulk'} request saved locally.`, tone: 'success' });
  }, [pushToast]);

  const addDonationOffer = useCallback((offer: Omit<DonationOffer, 'id' | 'createdAt' | 'status'>) => {
    const next: DonationOffer = {
      ...offer,
      id: `do-${Date.now()}`,
      status: 'Offered',
      createdAt: 'Just now',
    };
    setDonationOffers((prev) => [next, ...prev]);
    addToPassport({ name: offer.title, stream: 'Recyclable', source: 'donation', note: 'Donation offer (Demo)' });
    playSoftSound('success');
  }, [addToPassport, playSoftSound]);

  const advanceDonationStatus = useCallback((id: string) => {
    const flow: DonationOffer['status'][] = ['Offered', 'Matched', 'Arranged', 'Handed over', 'Thank-you'];
    setDonationOffers((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        const idx = flow.indexOf(d.status);
        const nextStatus = idx < flow.length - 1 ? flow[idx + 1] : d.status;
        return { ...d, status: nextStatus };
      })
    );
    playSoftSound('success');
  }, [playSoftSound]);

  const addMarketplaceListing = useCallback((item: Omit<MarketplaceListing, 'id' | 'createdAt' | 'status' | 'isMine'>) => {
    const next: MarketplaceListing = {
      ...item,
      id: `mk-${Date.now()}`,
      status: 'Offered',
      isMine: true,
      createdAt: 'Just now',
    };
    setMarketplace((prev) => [next, ...prev]);
    pushToast({ title: 'Listing posted (Demo)', description: item.title, tone: 'success' });
  }, [pushToast]);

  const deleteMarketplaceListing = useCallback((id: string) => {
    setMarketplace((prev) => prev.filter((m) => m.id !== id));
    pushToast({ title: 'Listing deleted', tone: 'info' });
  }, [pushToast]);

  const updateMarketplaceStatus = useCallback((id: string, status: MarketplaceListing['status']) => {
    setMarketplace((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
  }, []);

  const addToCart = useCallback((product: ShopProduct) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.product.id === product.id);
      if (existing) {
        return prev.map((c) =>
          c.product.id === product.id ? { ...c, qty: c.qty + 1 } : c
        );
      }
      return [...prev, { product, qty: 1 }];
    });
    pushToast({ title: 'Added to demo bag', description: `${product.title} — no real payment`, tone: 'success' });
  }, [pushToast]);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((c) => c.product.id !== productId));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const addDivertedKg = useCallback((kg: number) => {
    setDivertedKg((prev) => Math.round((prev + kg) * 10) / 10);
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const sortedCount = passport.filter((p) => p.source === 'scan' || p.source === 'search').length;
  const reusedCount = savedIdeas.length + passport.filter((p) => p.source === 'reuse').length;
  const donatedCount = donationOffers.length;
  const ecoScore = sortedCount * 1 + reusedCount * 3 + donatedCount * 3;
  const streakDays = Math.min(14, Math.max(1, passport.length + 2));

  const value: AppContextValue = {
    activeSection,
    setActiveSection,
    navPrefillQuery,
    setNavPrefillQuery,
    jumpToSearch,
    brand,
    updateBrand,
    resetBrand,
    themeMode,
    resolvedTheme,
    setThemeMode,
    atmosphere,
    setAtmosphere,
    calmMode,
    setCalmMode,
    soundEnabled,
    setSoundEnabled,
    hapticsEnabled,
    setHapticsEnabled,
    profile,
    updateProfile,
    showOnboarding,
    setShowOnboarding,
    itemsDb,
    regionRules,
    activeRegion,
    regionDisclaimer,
    scenarios,
    serverConfig,
    passport,
    addToPassport,
    savedIdeas,
    toggleSavedIdea,
    schedules,
    addSchedule,
    updateSchedule,
    deleteSchedule,
    skipScheduleDate,
    missedReports,
    reportMissedPickup,
    specialRequests,
    requestSpecialPickup,
    donationNeeds,
    donationOffers,
    addDonationOffer,
    advanceDonationStatus,
    marketplace,
    addMarketplaceListing,
    deleteMarketplaceListing,
    updateMarketplaceStatus,
    cart,
    addToCart,
    removeFromCart,
    clearCart,
    ecoScore,
    streakDays,
    sortedCount,
    reusedCount,
    donatedCount,
    divertedKg,
    addDivertedKg,
    commandOpen,
    setCommandOpen,
    notifications,
    markAllNotificationsRead,
    toasts,
    pushToast,
    dismissToast,
    playSoftSound,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

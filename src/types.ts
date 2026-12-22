export type WasteStream = 'Recyclable' | 'Organic' | 'Electronic' | 'General' | 'Hazardous';

export type NavSection =
  | 'home'
  | 'smart-sort'
  | 'pickups'
  | 'donate'
  | 'reuse'
  | 'marketplace'
  | 'shop'
  | 'impact'
  | 'assistant'
  | 'community'
  | 'settings';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface BrandConfig {
  appName: string;
  shortName: string;
  tagline: string;
  supportLine: string;
  wordmark: string;
  domain: string;
  supportEmail: string;
  metaDescription: string;
  accentOverride?: string;
}

export interface UserProfile {
  name: string;
  role: 'member' | 'owner';
  country: string;
  city: string;
  postcode: string;
  regionId: string;
  householdType: 'home' | 'apartment' | 'school' | 'business';
  goals: string[];
  onboardingDone: boolean;
  municipalityUrl?: string;
}

export interface WasteItem {
  id: string;
  name: string;
  aliases: string[];
  stream: WasteStream;
  secondaryStream?: string;
  regionDependent?: boolean;
  prepare: string[];
  doList: string[];
  dontList: string[];
  reuseIdeas: string[];
  donationSuitability: string;
  hazards?: string;
  localNotes: string;
}

export interface ScanItemResult {
  name: string;
  material: string;
  stream: WasteStream;
  confidence: number;
  condition: string;
  reusable: 'yes' | 'no' | 'maybe';
  preparationSteps: string[];
  disposalRoute: string;
  binOrDropOff: string;
  hazards: string[];
  reuseIdeas: string[];
  alternatives: string[];
  regionDependent?: boolean;
  safetyOverrideApplied?: boolean;
  safetyOverrideReason?: string;
  matchedDatabaseId?: string;
}

export interface SavedPassportEntry {
  id: string;
  name: string;
  stream: WasteStream;
  date: string;
  source: 'scan' | 'search' | 'reuse' | 'donation';
  note?: string;
}

export interface PickupSchedule {
  id: string;
  stream: 'Recyclable' | 'Organic' | 'General' | 'Electronic' | 'Bulk';
  label: string;
  daysOfWeek: number[]; // 0 Sun - 6 Sat
  frequency: 'weekly' | 'biweekly' | 'monthly';
  startDate: string; // YYYY-MM-DD
  reminderTime: string; // HH:mm
  paused: boolean;
  skippedDates: string[];
}

export interface MissedPickupReport {
  id: string;
  scheduleLabel: string;
  date: string;
  note: string;
  createdAt: string;
}

export interface SpecialPickupRequest {
  id: string;
  type: 'bulk' | 'ewaste';
  itemSummary: string;
  preferredDate: string;
  status: 'Requested (Demo)';
  createdAt: string;
}

export interface DonationNeed {
  id: string;
  orgName: string;
  orgType: 'NGO' | 'School' | 'Shelter' | 'Community Center' | 'Individual';
  verified: boolean;
  title: string;
  category: string;
  neededQty: number;
  fulfilledQty: number;
  unit: string;
  area: string;
  urgency: 'High' | 'Normal';
  description: string;
}

export interface DonationOffer {
  id: string;
  title: string;
  category: string;
  condition: string;
  handover: 'drop-off' | 'pickup' | 'public-meet';
  status: 'Offered' | 'Matched' | 'Arranged' | 'Handed over' | 'Thank-you';
  recipientName: string;
  createdAt: string;
  note: string;
}

export interface ReuseIdea {
  id: string;
  title: string;
  category: string;
  difficulty: 'Beginner' | 'Easy';
  timeMinutes: number;
  zeroCost: boolean;
  kidsFriendly: boolean;
  supervisionNote?: string;
  sourceTag: 'Human-written' | 'AI-drafted, reviewed' | 'AI-drafted, not reviewed';
  materials: string[];
  tools: string[];
  steps: string[];
  safety: string;
  result: string;
  image?: string;
}

export interface Scenario {
  id: string;
  title: string;
  keywords: string[];
  summary: string;
  sourceTag: 'Human-written' | 'AI-drafted, reviewed' | 'AI-drafted, not reviewed';
  requiresClarification?: {
    question: string;
    options: Array<{ id: string; label: string; note: string }>;
  };
  assumptions: string;
  safetyWarnings: string[];
  actions: {
    reuse: string[];
    donate: string[];
    sell: string[];
    compost: string[];
    dispose: string[];
  };
}

export interface MarketplaceListing {
  id: string;
  title: string;
  type: 'offer' | 'wanted';
  category: string;
  quantity: string;
  condition: string;
  area: string;
  description: string;
  availability: string;
  status: 'Offered' | 'Claimed' | 'Collected' | 'Reused';
  ownerName: string;
  isMine?: boolean;
  safeHandling?: string;
  createdAt: string;
}

export interface ShopProduct {
  id: string;
  title: string;
  makerId: string;
  makerName: string;
  price: number;
  madeFrom: string;
  category: string;
  story: string;
  image?: string;
  accentHue: 'recycle' | 'organic' | 'electronic' | 'primary';
  rating: number;
  reviewsCount: number;
  stock: number;
}

export interface ShopMaker {
  id: string;
  name: string;
  specialty: string;
  city: string;
  bio: string;
  completedSales: number;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone?: 'info' | 'success' | 'warning' | 'error';
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  demo?: boolean;
}

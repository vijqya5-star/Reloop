import React, { Suspense, lazy } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AmbientBackground } from './components/common/MotionPrimitives';
import { AppShell } from './components/layout/AppShell';
import { CommandPalette } from './components/layout/CommandPalette';
import { OnboardingModal } from './components/layout/OnboardingModal';
import { HomePage } from './pages/HomePage';

const SmartSortPage = lazy(() =>
  import('./pages/SmartSortPage').then((m) => ({ default: m.SmartSortPage }))
);
const PickupsPage = lazy(() =>
  import('./pages/PickupsPage').then((m) => ({ default: m.PickupsPage }))
);
const DonationHubPage = lazy(() =>
  import('./pages/DonationHubPage').then((m) => ({ default: m.DonationHubPage }))
);
const ReusePage = lazy(() =>
  import('./pages/ReusePage').then((m) => ({ default: m.ReusePage }))
);
const MarketplacePage = lazy(() =>
  import('./pages/MarketplacePage').then((m) => ({ default: m.MarketplacePage }))
);
const MakerShopPage = lazy(() =>
  import('./pages/MakerShopPage').then((m) => ({ default: m.MakerShopPage }))
);
const ImpactPage = lazy(() =>
  import('./pages/ImpactPage').then((m) => ({ default: m.ImpactPage }))
);
const AssistantPage = lazy(() =>
  import('./pages/AssistantPage').then((m) => ({ default: m.AssistantPage }))
);
const CommunityPage = lazy(() =>
  import('./pages/CommunityPage').then((m) => ({ default: m.CommunityPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

function PageLoader() {
  return (
    <div className="space-y-4 py-8" aria-label="Loading section">
      <div className="h-9 w-56 rounded-xl bg-[var(--theme-surface)] animate-pulse" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="h-44 rounded-3xl bg-[var(--theme-surface)] animate-pulse" />
        <div className="h-44 rounded-3xl bg-[var(--theme-surface)] animate-pulse" />
        <div className="h-44 rounded-3xl bg-[var(--theme-surface)] animate-pulse" />
      </div>
    </div>
  );
}

function ActiveView() {
  const { activeSection } = useApp();

  switch (activeSection) {
    case 'home':
      return <HomePage />;
    case 'smart-sort':
      return <SmartSortPage />;
    case 'pickups':
      return <PickupsPage />;
    case 'donate':
      return <DonationHubPage />;
    case 'reuse':
      return <ReusePage />;
    case 'marketplace':
      return <MarketplacePage />;
    case 'shop':
      return <MakerShopPage />;
    case 'impact':
      return <ImpactPage />;
    case 'assistant':
      return <AssistantPage />;
    case 'community':
      return <CommunityPage />;
    case 'settings':
      return <SettingsPage />;
    default:
      return <HomePage />;
  }
}

export default function App() {
  return (
    <AppProvider>
      <AmbientBackground />
      <AppShell>
        <Suspense fallback={<PageLoader />}>
          <ActiveView />
        </Suspense>
      </AppShell>
      <CommandPalette />
      <OnboardingModal />
    </AppProvider>
  );
}

import React, { useState } from 'react';
import {
  AlertCircle,
  Bell,
  Bot,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Download,
  HeartHandshake,
  Home,
  LineChart,
  Menu,
  Moon,
  RefreshCcw,
  ScanLine,
  Search,
  Settings,
  ShoppingBag,
  Sparkles,
  Store,
  Sun,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { useOnlineStatus, usePWAInstall } from '../../hooks/usePWAInstall';
import type { NavSection } from '../../types';
import { BrandLogo } from '../common/BrandLogo';
import { DemoBadge } from '../common/DemoBadge';

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  Icon: React.FC<{ className?: string }>;
  group: 'core' | 'circular' | 'account';
}> = [
  { id: 'home', label: 'Today', Icon: Home, group: 'core' },
  { id: 'smart-sort', label: 'Smart Sort', Icon: ScanLine, group: 'core' },
  { id: 'pickups', label: 'Pickups', Icon: CalendarClock, group: 'core' },
  { id: 'donate', label: 'Donation Hub', Icon: HeartHandshake, group: 'core' },
  { id: 'reuse', label: 'Reuse Ideas', Icon: RefreshCcw, group: 'circular' },
  { id: 'marketplace', label: 'Marketplace', Icon: Store, group: 'circular' },
  { id: 'shop', label: 'Maker Shop', Icon: ShoppingBag, group: 'circular' },
  { id: 'impact', label: 'Impact', Icon: LineChart, group: 'account' },
  { id: 'assistant', label: 'Eco Assistant', Icon: Bot, group: 'account' },
  { id: 'community', label: 'Community', Icon: Users, group: 'account' },
  { id: 'settings', label: 'Settings', Icon: Settings, group: 'account' },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    activeSection,
    setActiveSection,
    resolvedTheme,
    setThemeMode,
    setCommandOpen,
    notifications,
    markAllNotificationsRead,
    toasts,
    dismissToast,
    profile,
    setShowOnboarding,
    cart,
    brand,
  } = useApp();

  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const [collapsed, setCollapsed] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [showMoreSheet, setShowMoreSheet] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const cartCount = cart.reduce((acc, c) => acc + c.qty, 0);

  const navigate = (section: NavSection) => {
    setActiveSection(section);
    setShowMoreSheet(false);
    setShowNotifs(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex bg-transparent text-[var(--theme-text)] bg-noise relative">
      {/* Desktop collapsible sidebar */}
      <aside
        className={`hidden lg:flex flex-col sticky top-0 h-screen z-30 border-r border-[var(--theme-border)] bg-[var(--theme-surface-glass)] backdrop-blur-md transition-all duration-200 ${
          collapsed ? 'w-[76px]' : 'w-[252px]'
        }`}
      >
        <div className="flex items-center justify-between h-16 px-4 border-b border-[var(--theme-border)]">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center min-w-0 cursor-pointer"
            aria-label={brand.appName}
          >
            <BrandLogo variant={collapsed ? 'icon' : 'dark'} size={30} />
          </button>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] hover:bg-[var(--theme-tint)]/50 transition-colors cursor-pointer"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Main navigation">
          {(['core', 'circular', 'account'] as const).map((group) => (
            <div key={group} className="space-y-1">
              {!collapsed && (
                <p className="px-2.5 mb-1.5 text-[11px] font-semibold text-[var(--theme-text-muted)]">
                  {group === 'core' ? 'Daily Loop' : group === 'circular' ? 'Second Life' : 'More'}
                </p>
              )}
              {NAV_ITEMS.filter((i) => i.group === group).map(({ id, label, Icon }) => {
                const active = activeSection === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => navigate(id)}
                    title={collapsed ? label : undefined}
                    className={`w-full flex items-center gap-3 px-2.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[var(--theme-tint)] text-[var(--color-brand-dark)] dark:text-[var(--theme-text)]'
                        : 'text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] hover:bg-[var(--theme-text)]/[0.04]'
                    } ${collapsed ? 'justify-center' : ''}`}
                  >
                    <Icon className="w-4.5 h-4.5 shrink-0" />
                    {!collapsed && <span className="truncate">{label}</span>}
                    {!collapsed && id === 'shop' && cartCount > 0 && (
                      <span className="ml-auto text-xs font-semibold tabular-nums text-[var(--theme-primary)]">
                        {cartCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-[var(--theme-border)]">
          {!collapsed ? (
            <button
              type="button"
              onClick={() => setShowOnboarding(true)}
              className="w-full text-left p-2.5 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] hover:border-[var(--theme-primary)]/40 transition-colors cursor-pointer"
            >
              <p className="text-xs font-semibold truncate">{profile.city || 'Set your area'}</p>
              <p className="text-[11px] text-[var(--theme-text-muted)] truncate">
                {profile.householdType} · Setup wizard
              </p>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowOnboarding(true)}
              title="Setup wizard"
              className="w-full flex items-center justify-center p-2.5 rounded-xl text-[var(--theme-text-muted)] hover:bg-[var(--theme-tint)]/40 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
            </button>
          )}
        </div>
      </aside>

      {/* Main column */}
      <div className="flex-1 flex flex-col min-w-0 z-10">
        {/* Top bar */}
        <header className="sticky top-0 z-30 h-14 sm:h-16 flex items-center justify-between gap-3 px-4 lg:px-8 border-b border-[var(--theme-border)] bg-[var(--theme-surface-glass)] backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="lg:hidden flex items-center cursor-pointer"
              aria-label={brand.appName}
            >
              <BrandLogo size={26} />
            </button>

            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="hidden sm:flex items-center gap-2.5 px-3.5 py-2 rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface)] text-sm text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] hover:border-[var(--theme-primary)]/40 transition-colors w-64 md:w-80 cursor-pointer whitespace-nowrap"
            >
              <Search className="w-4 h-4 shrink-0" />
              <span className="truncate flex-1 text-left">Search items, pages, ideas…</span>
              <kbd className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-[var(--theme-bg)] border border-[var(--theme-border)]">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Open search"
              className="sm:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[var(--theme-text-muted)] hover:bg-[var(--theme-surface)] cursor-pointer"
            >
              <Search className="w-4.5 h-4.5" />
            </button>

            {!isInstalled && (isInstallable || isIOS) && (
              <button
                type="button"
                onClick={() => (isInstallable ? install() : setShowIOSGuide(true))}
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--theme-surface)] border border-[var(--theme-border)] hover:border-[var(--theme-primary)]/40 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Install app
              </button>
            )}

            <button
              type="button"
              onClick={() => setThemeMode(resolvedTheme === 'dark' ? 'light' : 'dark')}
              aria-label={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] hover:bg-[var(--theme-surface)] transition-colors cursor-pointer"
            >
              {resolvedTheme === 'dark' ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowNotifs((v) => !v);
                  if (!showNotifs && unreadCount > 0) markAllNotificationsRead();
                }}
                aria-label="Notifications"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] hover:bg-[var(--theme-surface)] transition-colors cursor-pointer relative"
              >
                <Bell className="w-4.5 h-4.5" />
                {unreadCount > 0 && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[var(--color-cat-hazard)]" />
                )}
              </button>

              <AnimatePresence>
                {showNotifs && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-2xl surface-card shadow-xl p-4 z-50"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-semibold text-sm">Reminders & updates</span>
                      <DemoBadge label="Demo reminders" />
                    </div>
                    <div className="space-y-2.5">
                      {notifications.map((n) => (
                        <div key={n.id} className="p-2.5 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)]">
                          <p className="text-xs font-semibold">{n.title}</p>
                          <p className="text-xs text-[var(--theme-text-muted)] mt-0.5">{n.body}</p>
                          <p className="text-[11px] text-[var(--theme-text-muted)] mt-1">{n.time}</p>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={() => navigate('settings')}
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface)] text-xs font-semibold hover:border-[var(--theme-primary)]/40 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span className="w-5 h-5 rounded-full bg-[var(--color-brand-dark)] text-[var(--color-accent)] flex items-center justify-center text-[10px]">
                {profile.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="max-w-[96px] truncate">{profile.name}</span>
            </button>
          </div>
        </header>

        {/* Offline indicator banner */}
        {!isOnline && (
          <div className="bg-[var(--color-cat-hazard)] text-white px-4 py-2 text-xs font-medium flex items-center justify-center gap-2">
            <WifiOff className="w-3.5 h-3.5 shrink-0" />
            <span>Offline mode — Search an Item, Pickup Schedule, and saved guides remain available.</span>
          </div>
        )}

        {/* Main view */}
        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-8 pb-28 lg:pb-12">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Quiet Footer */}
        <footer className="hidden lg:block border-t border-[var(--theme-border)] px-10 py-6 text-xs text-[var(--theme-text-muted)]">
          <div className="max-w-[1320px] mx-auto flex flex-wrap items-center justify-between gap-4">
            <span>
              {brand.appName} — {brand.supportLine}
            </span>
            <div className="flex items-center gap-5">
              <span>General sorting guidance only. Check your local rules.</span>
              <span>{brand.supportEmail}</span>
            </div>
          </div>
        </footer>
      </div>

      {/* Mobile bottom tab bar with raised center Scan button */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--theme-border)] bg-[var(--theme-surface)]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5 items-end h-[62px] px-1">
          {[
            { id: 'home' as NavSection, label: 'Home', Icon: Home },
            { id: 'pickups' as NavSection, label: 'Pickups', Icon: CalendarClock },
          ].map(({ id, label, Icon }) => {
            const active = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => navigate(id)}
                className={`flex flex-col items-center justify-center h-full gap-0.5 text-[10px] font-medium cursor-pointer ${
                  active ? 'text-[var(--theme-primary)]' : 'text-[var(--theme-text-muted)]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{label}</span>
              </button>
            );
          })}

          <div className="flex flex-col items-center justify-end pb-1">
            <button
              type="button"
              onClick={() => navigate('smart-sort')}
              aria-label="Scan waste"
              className="-mt-6 w-14 h-14 rounded-full bg-[var(--color-accent)] text-[var(--color-brand-dark)] shadow-lg flex items-center justify-center border-4 border-[var(--theme-surface)] active:scale-95 transition-transform cursor-pointer"
            >
              <ScanLine className="w-6 h-6" />
            </button>
            <span className="text-[10px] font-semibold text-[var(--theme-text)] mt-0.5">Scan</span>
          </div>

          <button
            type="button"
            onClick={() => navigate('donate')}
            className={`flex flex-col items-center justify-center h-full gap-0.5 text-[10px] font-medium cursor-pointer ${
              activeSection === 'donate' ? 'text-[var(--theme-primary)]' : 'text-[var(--theme-text-muted)]'
            }`}
          >
            <HeartHandshake className="w-5 h-5" />
            <span>Donate</span>
          </button>

          <button
            type="button"
            onClick={() => setShowMoreSheet(true)}
            className={`flex flex-col items-center justify-center h-full gap-0.5 text-[10px] font-medium cursor-pointer ${
              ['reuse', 'marketplace', 'shop', 'impact', 'assistant', 'community', 'settings'].includes(activeSection)
                ? 'text-[var(--theme-primary)]'
                : 'text-[var(--theme-text-muted)]'
            }`}
          >
            <Menu className="w-5 h-5" />
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* Mobile More bottom sheet */}
      <AnimatePresence>
        {showMoreSheet && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="lg:hidden fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end"
            onClick={() => setShowMoreSheet(false)}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-t-3xl bg-[var(--theme-surface)] border-t border-[var(--theme-border)] p-5 pb-safe max-h-[82vh] overflow-y-auto"
            >
              <div className="w-10 h-1.5 rounded-full bg-[var(--theme-border)] mx-auto mb-4" />
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-xl font-semibold">Explore {brand.appName}</h2>
                <button
                  type="button"
                  onClick={() => setShowMoreSheet(false)}
                  aria-label="Close menu"
                  className="p-2 rounded-xl hover:bg-[var(--theme-bg)] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {NAV_ITEMS.filter((i) => !['home', 'pickups', 'donate'].includes(i.id)).map(
                  ({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => navigate(id)}
                      className={`flex items-center gap-2.5 p-3.5 rounded-2xl border text-left text-sm font-medium cursor-pointer ${
                        activeSection === id
                          ? 'bg-[var(--theme-tint)] border-[var(--theme-primary)]/40 text-[var(--theme-text)]'
                          : 'bg-[var(--theme-bg)] border-[var(--theme-border)] text-[var(--theme-text)]'
                      }`}
                    >
                      <Icon className="w-4.5 h-4.5 shrink-0 text-[var(--theme-primary)]" />
                      <span className="truncate">{label}</span>
                    </button>
                  )
                )}
              </div>
              {!isInstalled && (isInstallable || isIOS) && (
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreSheet(false);
                    if (isInstallable) install();
                    else setShowIOSGuide(true);
                  }}
                  className="mt-4 w-full py-3 rounded-xl bg-[var(--color-brand-dark)] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Install {brand.appName} app
                </button>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* iOS install helper */}
      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="surface-card rounded-2xl p-6 max-w-sm w-full shadow-xl"
          >
            <h3 className="font-display text-xl font-semibold">Install on iPhone or iPad</h3>
            <p className="text-sm text-[var(--theme-text-muted)] mt-2 leading-relaxed">
              1. Tap the <strong>Share</strong> button in Safari.<br />
              2. Scroll down and select <strong>Add to Home Screen</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-4 w-full py-2.5 rounded-xl bg-[var(--theme-primary)] text-white text-sm font-semibold cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {/* Toast stack */}
      <div
        className="fixed top-20 right-4 z-[60] flex flex-col gap-2 w-80 max-w-[calc(100vw-2rem)] pointer-events-none"
        aria-live="polite"
      >
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, x: 24, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, scale: 0.96 }}
              className="pointer-events-auto surface-card rounded-2xl p-3.5 shadow-lg flex items-start gap-2.5"
            >
              <AlertCircle
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  t.tone === 'error'
                    ? 'text-[var(--color-cat-hazard)]'
                    : t.tone === 'warning'
                    ? 'text-[var(--color-cat-hazard)]'
                    : 'text-[var(--theme-primary)]'
                }`}
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold">{t.title}</p>
                {t.description && (
                  <p className="text-xs text-[var(--theme-text-muted)] mt-0.5">{t.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                aria-label="Dismiss notification"
                className="text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

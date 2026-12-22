import React from 'react';
import { Palette, RotateCcw } from 'lucide-react';
import { useApp, type AtmosphereId } from '../context/AppContext';
import { BrandLogo } from '../components/common/BrandLogo';
import { DemoBadge } from '../components/common/DemoBadge';

export function SettingsPage() {
  const {
    brand,
    updateBrand,
    resetBrand,
    themeMode,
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
    regionRules,
    setShowOnboarding,
    serverConfig,
    pushToast,
  } = useApp();

  return (
    <div className="space-y-8 max-w-4xl">
      <header>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold">Settings &amp; Branding</h1>
        <p className="text-sm text-[var(--theme-text-muted)] mt-1">
          Configure your region, accessibility preferences, and live white-label branding.
        </p>
      </header>

      {/* Profile & Region */}
      <section className="surface-card rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="font-display text-xl font-semibold">Region &amp; profile</h2>
          <button
            type="button"
            onClick={() => setShowOnboarding(true)}
            className="text-xs font-semibold text-[var(--theme-primary)] underline cursor-pointer"
          >
            Re-run setup wizard
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <label className="space-y-1">
            <span className="text-xs font-medium text-[var(--theme-text-muted)]">Display name</span>
            <input
              value={profile.name}
              onChange={(e) => updateProfile({ name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-medium text-[var(--theme-text-muted)]">Region sorting profile</span>
            <select
              value={profile.regionId}
              onChange={(e) => updateProfile({ regionId: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)]"
            >
              {regionRules.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-xs font-medium text-[var(--theme-text-muted)]">Your city (approximate)</span>
            <input
              value={profile.city}
              onChange={(e) => updateProfile({ city: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-medium text-[var(--theme-text-muted)]">
              Local municipality recycling URL (optional)
            </span>
            <input
              value={profile.municipalityUrl || ''}
              onChange={(e) => updateProfile({ municipalityUrl: e.target.value })}
              placeholder="https://..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)]"
            />
          </label>
        </div>
      </section>

      {/* Appearance & Accessibility */}
      <section className="surface-card rounded-3xl p-6 space-y-5">
        <h2 className="font-display text-xl font-semibold">Theme &amp; effects</h2>
        <div className="flex flex-wrap gap-2">
          {(['system', 'light', 'dark'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setThemeMode(mode)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold capitalize border cursor-pointer ${
                themeMode === mode
                  ? 'bg-[var(--color-brand-dark)] text-[var(--color-accent)] border-transparent'
                  : 'bg-[var(--theme-bg)] border-[var(--theme-border)]'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-[var(--theme-text-muted)]">Background atmosphere</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {([
              { id: 'botanical', label: 'Botanical Sage', preview: 'linear-gradient(135deg, #D5ECDC 0%, #EDF2EA 55%, #C5F277 100%)' },
              { id: 'fjord', label: 'Nordic Fjord', preview: 'linear-gradient(135deg, #D7E8F7 0%, #E8F1F4 55%, #BCE7D2 100%)' },
              { id: 'citrus', label: 'Sunlit Amber', preview: 'linear-gradient(135deg, #F5E1B8 0%, #F3EFE4 55%, #D9F2A4 100%)' },
              { id: 'lavender', label: 'Dusk Mist', preview: 'linear-gradient(135deg, #E2D9F5 0%, #EFEFF6 55%, #C8EDE0 100%)' },
            ] as Array<{ id: AtmosphereId; label: string; preview: string }>).map((at) => (
              <button
                key={at.id}
                type="button"
                onClick={() => setAtmosphere(at.id)}
                className={`p-2 rounded-2xl border text-left transition cursor-pointer ${
                  atmosphere === at.id
                    ? 'border-[var(--theme-primary)] ring-1 ring-[var(--theme-primary)]/40 bg-[var(--theme-tint)]/50'
                    : 'border-[var(--theme-border)] bg-[var(--theme-bg)]/60 hover:border-[var(--theme-primary)]/40'
                }`}
              >
                <div
                  className="h-9 rounded-xl mb-2 border border-black/5"
                  style={{ background: at.preview }}
                />
                <span className="block text-xs font-semibold">{at.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          {[
            { label: 'Calm mode (no drift/leaves)', value: calmMode, toggle: () => setCalmMode(!calmMode) },
            { label: 'Soft feedback sounds', value: soundEnabled, toggle: () => setSoundEnabled(!soundEnabled) },
            { label: 'Haptic vibration (mobile)', value: hapticsEnabled, toggle: () => setHapticsEnabled(!hapticsEnabled) },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.toggle}
              className={`p-3.5 rounded-2xl border text-left font-medium cursor-pointer ${
                item.value ? 'bg-[var(--theme-tint)] border-[var(--theme-primary)]' : 'bg-[var(--theme-bg)] border-[var(--theme-border)]'
              }`}
            >
              <span className="block">{item.label}</span>
              <span className="text-[11px] text-[var(--theme-text-muted)]">{item.value ? 'Enabled' : 'Off'}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Owner/Admin Live Branding Editor */}
      <section className="surface-card rounded-3xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold flex items-center gap-2">
              <Palette className="w-5 h-5 text-[var(--theme-primary)]" />
              Branding (Owner / Admin)
            </h2>
            <p className="text-xs text-[var(--theme-text-muted)] mt-0.5">
              Changes update header, document title, and accent live from the single brand config.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              resetBrand();
              pushToast({ title: 'Brand reset to default', tone: 'info' });
            }}
            className="px-3.5 py-2 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset to default
          </button>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--color-brand-dark)] flex flex-wrap items-center justify-between gap-3">
          <BrandLogo variant="light" size={34} />
          <span className="text-xs text-white/80">{brand.tagline}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <label className="space-y-1">
            <span className="text-xs font-medium text-[var(--theme-text-muted)]">App name / wordmark</span>
            <input
              value={brand.appName}
              onChange={(e) =>
                updateBrand({
                  appName: e.target.value,
                  wordmark: e.target.value,
                  shortName: e.target.value.slice(0, 12),
                })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-medium text-[var(--theme-text-muted)]">Tagline</span>
            <input
              value={brand.tagline}
              onChange={(e) => updateBrand({ tagline: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)]"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="font-medium text-[var(--theme-text-muted)]">Accent color:</span>
          {[
            { label: 'Electric Lime (Default)', value: '#C5F277' },
            { label: 'Mint Spark', value: '#9BF6C3' },
            { label: 'Warm Citrus', value: '#F5E06C' },
            { label: 'Sky Mist', value: '#9CE5FF' },
          ].map((sw) => (
            <button
              key={sw.value}
              type="button"
              onClick={() => updateBrand({ accentOverride: sw.value })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--theme-border)] bg-[var(--theme-bg)] cursor-pointer"
            >
              <span className="w-3.5 h-3.5 rounded-full border border-black/15" style={{ backgroundColor: sw.value }} />
              {sw.label}
            </button>
          ))}
        </div>
      </section>

      {/* Connected Services Summary */}
      <section className="surface-card rounded-3xl p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold">Feature mode overview</h2>
          <DemoBadge label="Honesty report" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[var(--theme-text-muted)]">
          <p>· AI Photo Scanner: <strong className="text-[var(--theme-text)]">{serverConfig.aiConnected ? 'Connected (server-side)' : 'Demo mode (not connected)'}</strong></p>
          <p>· Max upload size: <strong className="text-[var(--theme-text)]">{serverConfig.maxUploadMb} MB per photo</strong></p>
          <p>· Database &amp; Auth: <strong className="text-[var(--theme-text)]">{serverConfig.databaseConnected ? 'Configured' : 'Local / in-memory demo'}</strong></p>
          <p>· Maker Shop Payments: <strong className="text-[var(--theme-text)]">{serverConfig.paymentsConnected ? 'Configured' : 'Demo only (no real charges)'}</strong></p>
        </div>
      </section>
    </div>
  );
}

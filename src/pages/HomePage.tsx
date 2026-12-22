import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarClock,
  HeartHandshake,
  Lightbulb,
  PackagePlus,
  ScanLine,
  Search,
  Sparkles,
  Truck,
} from 'lucide-react';
import { GENERATED_ASSETS } from '../config/assets';
import { useApp } from '../context/AppContext';
import { DEMO_LOOP_STORIES, DEMO_REUSE_IDEAS } from '../data/demoData';
import { DemoBadge } from '../components/common/DemoBadge';
import {
  LoopDivider,
  MagneticButton,
  ProgressRing,
  SafeImage,
} from '../components/common/MotionPrimitives';
import { StreamBadge } from '../components/common/StreamBadge';

const ORBIT_ITEMS = [
  { raw: 'Bottle', craft: 'Planter', angle: 0, color: 'var(--color-cat-recycle)' },
  { raw: 'Can', craft: 'Pen Cup', angle: 90, color: 'var(--theme-primary)' },
  { raw: 'Box', craft: 'Organizer', angle: 180, color: 'var(--color-cat-organic)' },
  { raw: 'Jar', craft: 'Lamp', angle: 270, color: 'var(--color-cat-electronic)' },
];

export function HomePage() {
  const {
    brand,
    profile,
    setActiveSection,
    jumpToSearch,
    schedules,
    ecoScore,
    streakDays,
    donationNeeds,
    passport,
    setShowOnboarding,
  } = useApp();

  const [morphed, setMorphed] = useState(false);

  const nextPickup = useMemo(() => {
    const active = schedules.filter((s) => !s.paused && s.daysOfWeek.length > 0);
    if (active.length === 0) return null;
    const today = new Date().getDay();
    let best: { schedule: (typeof active)[number]; daysAway: number } | null = null;
    for (const s of active) {
      for (const d of s.daysOfWeek) {
        const diff = (d - today + 7) % 7;
        if (!best || diff < best.daysAway) {
          best = { schedule: s, daysAway: diff };
        }
      }
    }
    return best;
  }, [schedules]);

  const greetingHour = new Date().getHours();
  const greeting =
    greetingHour < 12 ? 'Good morning' : greetingHour < 18 ? 'Good afternoon' : 'Good evening';

  const topStory = DEMO_LOOP_STORIES[0];

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Hero Split Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between py-2 sm:py-4">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--theme-text-muted)]">
              <span>{greeting}, {profile.name}</span>
              <span aria-hidden="true">·</span>
              <span>{profile.city}</span>
              {!profile.onboardingDone && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => setShowOnboarding(true)}
                    className="underline font-medium text-[var(--theme-primary)] cursor-pointer"
                  >
                    Personalize in 60s
                  </button>
                </>
              )}
            </div>

            <h1 className="hero-display font-display font-semibold text-[var(--theme-text)]">
              {brand.tagline}
            </h1>

            <p className="text-base sm:text-lg text-[var(--theme-text-muted)] max-w-xl leading-relaxed">
              {brand.supportLine}
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <MagneticButton
              onClick={() => setActiveSection('smart-sort')}
              className="px-6 py-3.5 rounded-2xl bg-[var(--color-brand-dark)] text-[var(--color-accent)] font-semibold text-sm inline-flex items-center gap-2 shadow-sm hover:opacity-95 transition cursor-pointer whitespace-nowrap"
            >
              <ScanLine className="w-4.5 h-4.5" />
              Scan waste now
            </MagneticButton>
            <button
              type="button"
              onClick={() => jumpToSearch('')}
              className="px-5 py-3.5 rounded-2xl surface-card font-semibold text-sm inline-flex items-center gap-2 hover:border-[var(--theme-primary)]/40 transition cursor-pointer whitespace-nowrap"
            >
              <Search className="w-4 h-4 text-[var(--theme-primary)]" />
              Search 260+ items
            </button>
          </div>

          {/* Interactive orbiting loop motif */}
          <div className="mt-8 pt-6 border-t border-[var(--theme-border)] flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setMorphed((m) => !m)}
              className="inline-flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-lg bg-[var(--theme-tint)] text-[var(--color-brand-dark)] dark:text-[var(--theme-text)] cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {morphed ? 'Showing second life (tap to reset)' : 'Tap to morph into second life'}
            </button>
            <div className="flex flex-wrap items-center gap-2">
              {ORBIT_ITEMS.map((item) => (
                <motion.button
                  key={item.raw}
                  type="button"
                  onClick={() => setMorphed((m) => !m)}
                  layout
                  whileHover={{ y: -2 }}
                  className="px-3 py-1.5 rounded-xl surface-card text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span>{morphed ? item.craft : item.raw}</span>
                </motion.button>
              ))}
            </div>
          </div>
        </div>

        {/* Visual Editorial Anchor */}
        <div className="lg:col-span-5 relative rounded-3xl overflow-hidden border border-[var(--theme-border)] min-h-[280px] sm:min-h-[340px]">
          <SafeImage
            src={GENERATED_ASSETS.heroCraft}
            alt="Organized amber glass jars, metal canisters, and greenery in a calm home sorting corner"
            fallbackTitle="Circular home sorting corner"
            className="w-full h-full object-cover lg:h-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent flex flex-col justify-end p-5 sm:p-6">
            <p className="text-white/80 text-xs font-medium">
              Hybrid sorting · Photo scan + offline rules
            </p>
            <p className="font-display text-white text-xl sm:text-2xl font-semibold mt-1">
              Turn everyday clutter into clear next steps.
            </p>
          </div>
        </div>
      </section>

      {/* Quick Actions Bar */}
      <section aria-label="Quick actions" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: 'Scan item', desc: 'AI photo check', Icon: ScanLine, action: () => setActiveSection('smart-sort') },
          { label: 'Search item', desc: 'Instant offline guide', Icon: Search, action: () => jumpToSearch('') },
          { label: 'Add pickup', desc: 'Set reminders', Icon: CalendarClock, action: () => setActiveSection('pickups') },
          { label: 'Donate', desc: 'Local needs board', Icon: HeartHandshake, action: () => setActiveSection('donate') },
          { label: 'Post leftover', desc: 'Free exchange', Icon: PackagePlus, action: () => setActiveSection('marketplace') },
        ].map(({ label, desc, Icon, action }) => (
          <button
            key={label}
            type="button"
            onClick={action}
            className="surface-card rounded-2xl p-4 text-left hover:border-[var(--theme-primary)]/45 transition-all group cursor-pointer"
          >
            <Icon className="w-5 h-5 text-[var(--theme-primary)] mb-2.5 group-hover:scale-105 transition-transform" />
            <p className="text-sm font-semibold">{label}</p>
            <p className="text-xs text-[var(--theme-text-muted)] mt-0.5">{desc}</p>
          </button>
        ))}
      </section>

      {/* Primary Bento Dashboard Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Next Pickup Card */}
        <div className="lg:col-span-5 surface-card rounded-3xl p-6 flex flex-col justify-between overflow-hidden relative">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[var(--theme-text-muted)]">Next pickup</p>
              <h2 className="font-display text-2xl font-semibold mt-1">
                {nextPickup
                  ? nextPickup.daysAway === 0
                    ? 'Pickup is today'
                    : nextPickup.daysAway === 1
                    ? `Put out ${nextPickup.schedule.stream.toLowerCase()} tonight`
                    : `In ${nextPickup.daysAway} days`
                  : 'No schedule set yet'}
              </h2>
            </div>
            <DemoBadge label="Local schedule" />
          </div>

          <div className="my-6 flex items-center gap-5">
            <ProgressRing
              progress={nextPickup ? Math.max(0.18, 1 - nextPickup.daysAway / 7) : 0.1}
              size={84}
              strokeWidth={7}
            >
              <span className="font-display text-xl font-bold tabular-nums">
                {nextPickup ? `${nextPickup.daysAway}d` : '—'}
              </span>
            </ProgressRing>
            <div className="space-y-2 min-w-0">
              {nextPickup && (
                <>
                  <StreamBadge stream={nextPickup.schedule.stream} size="sm" />
                  <p className="text-sm text-[var(--theme-text-muted)] truncate">
                    {nextPickup.schedule.label}
                  </p>
                  <p className="text-xs text-[var(--theme-text-muted)] flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5 truck-move text-[var(--theme-primary)]" />
                    Reminder at {nextPickup.schedule.reminderTime} (in-app demo)
                  </p>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-[var(--theme-border)]">
            <span className="text-xs text-[var(--theme-text-muted)]">User-entered schedule</span>
            <button
              type="button"
              onClick={() => setActiveSection('pickups')}
              className="text-xs font-semibold text-[var(--theme-primary)] inline-flex items-center gap-1 hover:underline cursor-pointer"
            >
              Open calendar <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* ReLoop Score & Streak */}
        <div className="lg:col-span-4 rounded-3xl p-6 bg-[var(--color-brand-dark)] text-white flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-white/75">{brand.appName} Score</span>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-white/10 text-white/85">
              Demo data
            </span>
          </div>

          <div className="my-5 flex items-baseline gap-3">
            <span className="font-display text-5xl sm:text-6xl font-bold tabular-nums text-[var(--color-accent)]">
              {ecoScore}
            </span>
            <span className="text-sm text-white/75">points · {streakDays}-day streak</span>
          </div>

          <p className="text-xs text-white/75 leading-relaxed">
            Transparent formula: +1 per sorted item, +3 per saved reuse project, +3 per donation offer.
          </p>

          <button
            type="button"
            onClick={() => setActiveSection('impact')}
            className="mt-5 w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/18 text-xs font-semibold text-white transition cursor-pointer"
          >
            View Impact &amp; Loop Tree
          </button>
        </div>

        {/* Today's Reuse Tip */}
        <div className="lg:col-span-3 surface-card rounded-3xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <Lightbulb className="w-5 h-5 text-[var(--theme-primary)]" />
              <span className="text-[11px] font-medium text-[var(--theme-text-muted)]">Today&apos;s tip</span>
            </div>
            <h3 className="font-display text-lg font-semibold leading-snug">
              Keep bottle caps screwed on empty plastic bottles
            </h3>
            <p className="text-xs text-[var(--theme-text-muted)] mt-2 leading-relaxed">
              Loose small caps fall through sorting screens. Check your local rule, squeeze gently, and re-cap before recycling.
            </p>
          </div>
          <button
            type="button"
            onClick={() => jumpToSearch('Plastic bottle')}
            className="mt-4 text-xs font-semibold text-[var(--theme-primary)] inline-flex items-center gap-1 hover:underline cursor-pointer"
          >
            See full guidance <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      <LoopDivider />

      {/* Secondary Bento: Donation Needs & Trending Reuse Ideas */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl font-semibold">Nearby donation needs</h2>
              <p className="text-xs text-[var(--theme-text-muted)]">
                Verified orgs &amp; community requests · <span className="font-medium">Demo data</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('donate')}
              className="text-xs font-semibold text-[var(--theme-primary)] hover:underline cursor-pointer whitespace-nowrap"
            >
              See all
            </button>
          </div>
          <div className="space-y-3">
            {donationNeeds.slice(0, 3).map((need) => {
              const pct = Math.round((need.fulfilledQty / need.neededQty) * 100);
              return (
                <div key={need.id} className="surface-card rounded-2xl p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-[var(--theme-text-muted)]">
                        {need.orgName} · {need.orgType}
                        {need.verified ? ' · Verified (demo)' : ''}
                      </p>
                      <h3 className="text-sm font-semibold mt-0.5 truncate">{need.title}</h3>
                    </div>
                    <span className="text-xs font-semibold tabular-nums text-[var(--theme-primary)] shrink-0">
                      {need.fulfilledQty}/{need.neededQty}
                    </span>
                  </div>
                  <div className="mt-3 h-2 rounded-full bg-[var(--theme-bg)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--theme-primary)]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl font-semibold">Trending reuse projects</h2>
              <p className="text-xs text-[var(--theme-text-muted)]">Beginner-safe, human-written guides</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('reuse')}
              className="text-xs font-semibold text-[var(--theme-primary)] hover:underline cursor-pointer whitespace-nowrap"
            >
              Explore ideas
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {DEMO_REUSE_IDEAS.slice(0, 2).map((idea) => (
              <button
                key={idea.id}
                type="button"
                onClick={() => setActiveSection('reuse')}
                className="surface-card rounded-2xl overflow-hidden text-left hover:border-[var(--theme-primary)]/40 transition cursor-pointer flex flex-col"
              >
                <SafeImage
                  src={idea.image}
                  alt={idea.title}
                  fallbackTitle={idea.category}
                  className="w-full h-32 object-cover"
                />
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-[11px] text-[var(--theme-text-muted)]">
                      {idea.category} · {idea.timeMinutes} min
                    </p>
                    <h3 className="text-sm font-semibold mt-1 leading-snug">{idea.title}</h3>
                  </div>
                  <p className="text-[11px] text-[var(--theme-primary)] font-medium mt-2">
                    {idea.sourceTag}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Recent Activity + Monthly Community Story */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 surface-card rounded-3xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-xl font-semibold">Recent Waste Passport</h2>
            <DemoBadge label="Saved locally" />
          </div>
          <div className="divide-y divide-[var(--theme-border)]">
            {passport.slice(0, 4).map((entry) => (
              <div key={entry.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{entry.name}</p>
                  <p className="text-xs text-[var(--theme-text-muted)]">
                    {entry.date} · {entry.source}
                  </p>
                </div>
                <StreamBadge stream={entry.stream} size="xs" />
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 rounded-3xl overflow-hidden surface-card grid grid-cols-1 sm:grid-cols-12 items-stretch">
          <div className="sm:col-span-5 min-h-[180px]">
            <SafeImage
              src={GENERATED_ASSETS.donationDrive}
              alt="Sunlit community reuse hub with neatly sorted crates of clothes and books"
              fallbackTitle="Community Story"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="sm:col-span-7 p-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-[var(--theme-primary)]">{topStory.tag}</p>
              <h2 className="font-display text-2xl font-semibold mt-1 leading-snug">
                {topStory.title}
              </h2>
              <p className="text-sm text-[var(--theme-text-muted)] mt-2">
                <strong>Before:</strong> {topStory.before} <br />
                <strong>After:</strong> {topStory.after}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('community')}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--theme-primary)] hover:underline cursor-pointer"
            >
              Read more Loop Stories <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

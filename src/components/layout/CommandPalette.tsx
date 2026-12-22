import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Search, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DEMO_REUSE_IDEAS } from '../../data/demoData';
import type { NavSection } from '../../types';
import { StreamBadge } from '../common/StreamBadge';

const PAGE_LINKS: Array<{ id: NavSection; title: string; subtitle: string }> = [
  { id: 'home', title: 'Today dashboard', subtitle: 'Home overview, next pickup, and quick actions' },
  { id: 'smart-sort', title: 'Smart Sort', subtitle: 'AI photo scanner, offline search & sort game' },
  { id: 'pickups', title: 'Pickup Schedule', subtitle: 'Recurring days, reminders, .ics export' },
  { id: 'donate', title: 'Donation Hub', subtitle: 'Give, Needs Board & drop-off map' },
  { id: 'reuse', title: 'Reuse Ideas & Problem Solver', subtitle: '12 real-life scenarios & DIY guides' },
  { id: 'marketplace', title: 'Reuse Marketplace', subtitle: 'Free exchange & Wanted Board' },
  { id: 'shop', title: 'Maker Shop', subtitle: 'Crafted reused goods (demo)' },
  { id: 'impact', title: 'Impact & Score', subtitle: 'ReLoop Score, charts & Loop Tree' },
  { id: 'assistant', title: 'Eco Assistant', subtitle: 'Region-aware sustainability chat' },
  { id: 'community', title: 'Community', subtitle: 'Challenges, events & Teacher Mode' },
  { id: 'settings', title: 'Settings & Branding', subtitle: 'Region, theme, calm mode & live brand editor' },
];

export function CommandPalette() {
  const {
    commandOpen,
    setCommandOpen,
    setActiveSection,
    jumpToSearch,
    itemsDb,
    scenarios,
    marketplace,
    donationNeeds,
  } = useApp();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (commandOpen) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [commandOpen]);

  useEffect(() => {
    if (!commandOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCommandOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [commandOpen, setCommandOpen]);

  const q = query.trim().toLowerCase();

  const matchedItems = useMemo(() => {
    if (!q) return itemsDb.slice(0, 4);
    return itemsDb
      .filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          i.aliases.some((a) => a.toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [itemsDb, q]);

  const matchedPages = useMemo(() => {
    if (!q) return PAGE_LINKS.slice(0, 5);
    return PAGE_LINKS.filter(
      (p) => p.title.toLowerCase().includes(q) || p.subtitle.toLowerCase().includes(q)
    );
  }, [q]);

  const matchedIdeas = useMemo(() => {
    if (!q) return [];
    return DEMO_REUSE_IDEAS.filter((r) => r.title.toLowerCase().includes(q)).slice(0, 3);
  }, [q]);

  const matchedScenarios = useMemo(() => {
    if (!q) return [];
    return scenarios
      .filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.keywords.some((k) => k.toLowerCase().includes(q))
      )
      .slice(0, 3);
  }, [scenarios, q]);

  const matchedNeeds = useMemo(() => {
    if (!q) return [];
    return donationNeeds.filter((d) => d.title.toLowerCase().includes(q)).slice(0, 3);
  }, [donationNeeds, q]);

  const matchedMarket = useMemo(() => {
    if (!q) return [];
    return marketplace.filter((m) => m.title.toLowerCase().includes(q)).slice(0, 3);
  }, [marketplace, q]);

  return (
    <AnimatePresence>
      {commandOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] bg-black/45 backdrop-blur-xs flex items-start justify-center pt-[10vh] px-4"
          onClick={() => setCommandOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            className="surface-card rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden"
            role="dialog"
            aria-label="Command palette"
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--theme-border)]">
              <Search className="w-4.5 h-4.5 text-[var(--theme-text-muted)] shrink-0" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder='Search "battery", "pizza box", "carpenter", or a page…'
                className="flex-1 bg-transparent outline-none text-sm placeholder:text-[var(--theme-text-muted)]"
              />
              <button
                type="button"
                onClick={() => setCommandOpen(false)}
                aria-label="Close search"
                className="p-1 rounded-lg hover:bg-[var(--theme-bg)] cursor-pointer"
              >
                <X className="w-4 h-4 text-[var(--theme-text-muted)]" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
              {matchedItems.length > 0 && (
                <div>
                  <p className="px-2 mb-1.5 text-[11px] font-semibold text-[var(--theme-text-muted)]">
                    Sorting guide items
                  </p>
                  <div className="space-y-1">
                    {matchedItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          jumpToSearch(item.name);
                          setCommandOpen(false);
                        }}
                        className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl hover:bg-[var(--theme-bg)] text-left cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{item.name}</p>
                          <p className="text-xs text-[var(--theme-text-muted)] truncate">
                            {item.prepare[0]}
                          </p>
                        </div>
                        <StreamBadge stream={item.stream} size="xs" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matchedScenarios.length > 0 && (
                <div>
                  <p className="px-2 mb-1.5 text-[11px] font-semibold text-[var(--theme-text-muted)]">
                    Real-life problem solver
                  </p>
                  {matchedScenarios.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setActiveSection('reuse');
                        setCommandOpen(false);
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[var(--theme-bg)] text-left cursor-pointer"
                    >
                      <span className="text-sm font-medium">{s.title}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[var(--theme-text-muted)]" />
                    </button>
                  ))}
                </div>
              )}

              {matchedIdeas.length > 0 && (
                <div>
                  <p className="px-2 mb-1.5 text-[11px] font-semibold text-[var(--theme-text-muted)]">
                    Reuse projects
                  </p>
                  {matchedIdeas.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setActiveSection('reuse');
                        setCommandOpen(false);
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[var(--theme-bg)] text-left cursor-pointer"
                    >
                      <span className="text-sm font-medium">{r.title}</span>
                      <span className="text-xs text-[var(--theme-text-muted)]">{r.timeMinutes} min</span>
                    </button>
                  ))}
                </div>
              )}

              {matchedNeeds.length > 0 && (
                <div>
                  <p className="px-2 mb-1.5 text-[11px] font-semibold text-[var(--theme-text-muted)]">
                    Donation needs
                  </p>
                  {matchedNeeds.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        setActiveSection('donate');
                        setCommandOpen(false);
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[var(--theme-bg)] text-left cursor-pointer"
                    >
                      <span className="text-sm font-medium truncate">{n.title}</span>
                      <span className="text-xs text-[var(--theme-text-muted)]">{n.orgName}</span>
                    </button>
                  ))}
                </div>
              )}

              {matchedMarket.length > 0 && (
                <div>
                  <p className="px-2 mb-1.5 text-[11px] font-semibold text-[var(--theme-text-muted)]">
                    Marketplace
                  </p>
                  {matchedMarket.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setActiveSection('marketplace');
                        setCommandOpen(false);
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[var(--theme-bg)] text-left cursor-pointer"
                    >
                      <span className="text-sm font-medium truncate">{m.title}</span>
                      <span className="text-xs text-[var(--theme-text-muted)]">{m.type}</span>
                    </button>
                  ))}
                </div>
              )}

              {matchedPages.length > 0 && (
                <div>
                  <p className="px-2 mb-1.5 text-[11px] font-semibold text-[var(--theme-text-muted)]">
                    Pages
                  </p>
                  <div className="space-y-0.5">
                    {matchedPages.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setActiveSection(p.id);
                          setCommandOpen(false);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[var(--theme-bg)] text-left cursor-pointer"
                      >
                        <div>
                          <p className="text-sm font-medium">{p.title}</p>
                          <p className="text-xs text-[var(--theme-text-muted)]">{p.subtitle}</p>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-[var(--theme-text-muted)]" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matchedItems.length === 0 &&
                matchedPages.length === 0 &&
                matchedIdeas.length === 0 &&
                matchedScenarios.length === 0 &&
                matchedNeeds.length === 0 &&
                matchedMarket.length === 0 && (
                  <p className="text-center text-sm text-[var(--theme-text-muted)] py-8">
                    No direct matches for &ldquo;{query}&rdquo;. Try Smart Sort search or Eco Assistant.
                  </p>
                )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

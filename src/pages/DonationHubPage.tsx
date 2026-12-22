import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  CheckCircle2,
  Heart,
  MapPin,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEMO_DONATION_DRIVES, DEMO_MAP_POINTS } from '../data/demoData';
import { DemoBadge } from '../components/common/DemoBadge';

const CATEGORIES = [
  'Clothes',
  'Books and stationery',
  'School supplies',
  'Furniture',
  'Household items',
  'Toys',
  'Small working electronics',
  'Tools and craft materials',
];

export function DonationHubPage() {
  const {
    donationNeeds,
    donationOffers,
    addDonationOffer,
    advanceDonationStatus,
    setActiveSection,
    pushToast,
  } = useApp();

  const [tab, setTab] = useState<'needs' | 'give' | 'map'>('needs');
  const [mapFilter, setMapFilter] = useState<'all' | 'donation' | 'recycling' | 'workshop'>('all');

  // 3-step Give flow
  const [step, setStep] = useState(1);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [condition, setCondition] = useState('Clean & working');
  const [handover, setHandover] = useState<'drop-off' | 'pickup' | 'public-meet'>('drop-off');
  const [checks, setChecks] = useState({ clean: true, complete: true, working: true, safe: true });
  const [note, setNote] = useState('');

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (tab !== 'map' || !mapContainerRef.current) return;
    if (!mapInstanceRef.current) {
      mapInstanceRef.current = L.map(mapContainerRef.current).setView([37.7749, -122.42], 13);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(mapInstanceRef.current);
    }

    const map = mapInstanceRef.current;
    map.eachLayer((layer) => {
      if (layer instanceof L.CircleMarker) {
        map.removeLayer(layer);
      }
    });

    const filtered = DEMO_MAP_POINTS.filter(
      (p) => mapFilter === 'all' || p.type === mapFilter
    );

    filtered.forEach((pt) => {
      const color =
        pt.type === 'donation' ? '#1F8A5B' : pt.type === 'recycling' ? '#2E7DD7' : '#7A4FD6';
      L.circleMarker([pt.lat, pt.lng], {
        radius: 10,
        fillColor: color,
        color: '#ffffff',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.9,
      })
        .addTo(map)
        .bindPopup(
          `<strong>${pt.name}</strong><br/><span style="font-size:12px;">${pt.accepts}</span><br/><span style="font-size:11px;opacity:0.75;">${pt.hours} · Demo point</span>`
        );
    });

    return () => {
      // keep instance while mounted on map tab
    };
  }, [tab, mapFilter]);

  useEffect(() => {
    return () => {
      mapInstanceRef.current?.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  const passesFitChecklist = checks.clean && checks.complete && checks.working && checks.safe;

  const submitDonation = () => {
    if (!title.trim()) return;
    addDonationOffer({
      title: title.trim(),
      category,
      condition,
      handover,
      recipientName: 'Local verified match (Demo)',
      note: note.trim() || 'In-app messaging only — no public phone or address.',
    });
    setTitle('');
    setNote('');
    setStep(1);
    setTab('needs');
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-3xl sm:text-4xl font-semibold">Donation Hub</h1>
            <DemoBadge label="Demo data" />
          </div>
          <p className="text-sm text-[var(--theme-text-muted)] mt-1">
            Give cleanly, support local verified organizations, or locate approximate drop-off points.
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--theme-surface)] border border-[var(--theme-border)]">
          {(
            [
              { id: 'needs', label: 'Needs Board' },
              { id: 'give', label: 'Give an item' },
              { id: 'map', label: 'Drop-off Map' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                tab === t.id
                  ? 'bg-[var(--color-brand-dark)] text-[var(--color-accent)]'
                  : 'text-[var(--theme-text-muted)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      {/* Safety Rules & Trust */}
      <div className="p-4 rounded-2xl surface-card flex flex-wrap items-start justify-between gap-4 text-xs">
        <div className="space-y-1 max-w-2xl">
          <p className="font-semibold text-[var(--theme-text)] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[var(--theme-primary)]" />
            Safety &amp; Verification Policy
          </p>
          <p className="text-[var(--theme-text-muted)]">
            Do NOT donate expired food, opened medicines, recalled items, hazardous goods, or unsafe damaged items. Verified organizations require a reviewed profile plus completed handovers (individual requests are labeled separately). No real donations occur in demo mode.
          </p>
        </div>
        <span className="text-[var(--theme-text-muted)]">In-app messaging only · No public addresses</span>
      </div>

      {/* NEEDS BOARD */}
      {tab === 'needs' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {donationNeeds.map((need) => {
              const pct = Math.round((need.fulfilledQty / need.neededQty) * 100);
              return (
                <article key={need.id} className="surface-card rounded-3xl p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-[var(--theme-text-muted)]">
                      <span>{need.orgType}{need.verified ? ' · Verified (demo)' : ' · Individual'}</span>
                      <DemoBadge label="Demo" />
                    </div>
                    <h2 className="font-display text-lg font-semibold leading-snug">{need.title}</h2>
                    <p className="text-xs font-medium text-[var(--theme-primary)]">{need.orgName}</p>
                    <p className="text-xs text-[var(--theme-text-muted)] leading-relaxed">{need.description}</p>
                    <p className="text-[11px] text-[var(--theme-text-muted)] flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {need.area}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-medium tabular-nums">
                      <span>{need.fulfilledQty} / {need.neededQty} {need.unit}</span>
                      <span>{pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--theme-bg)] overflow-hidden">
                      <div className="h-full rounded-full bg-[var(--theme-primary)]" style={{ width: `${pct}%` }} />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setTitle(need.title);
                        setCategory(need.category);
                        setTab('give');
                      }}
                      className="mt-2 w-full py-2 rounded-xl bg-[var(--theme-tint)] text-[var(--color-brand-dark)] dark:text-[var(--theme-text)] text-xs font-semibold cursor-pointer"
                    >
                      Offer items
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Active Donation Drives */}
          <section className="space-y-3">
            <h2 className="font-display text-2xl font-semibold">Active community drives</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {DEMO_DONATION_DRIVES.map((dr) => (
                <div key={dr.id} className="surface-card rounded-2xl p-5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-[var(--theme-text-muted)]">
                    <span>{dr.dates} · {dr.organizer}</span>
                    <DemoBadge />
                  </div>
                  <h3 className="font-display text-lg font-semibold">{dr.title}</h3>
                  <p className="text-xs text-[var(--theme-text-muted)]">{dr.location}</p>
                  <div className="h-2 rounded-full bg-[var(--theme-bg)] overflow-hidden">
                    <div className="h-full rounded-full bg-[var(--theme-primary)]" style={{ width: `${dr.progress}%` }} />
                  </div>
                  <p className="text-[11px] text-[var(--theme-text-muted)]">{dr.goalLabel}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Handover journey */}
          <section className="space-y-3">
            <h2 className="font-display text-2xl font-semibold">Your handover journey</h2>
            <div className="space-y-3">
              {donationOffers.map((offer) => (
                <div key={offer.id} className="surface-card rounded-2xl p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs text-[var(--theme-text-muted)]">
                        {offer.category} · {offer.handover} · {offer.createdAt}
                      </p>
                      <h3 className="text-sm font-semibold">{offer.title}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        advanceDonationStatus(offer.id);
                        pushToast({ title: 'Handover stage updated (Demo)', tone: 'success' });
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[var(--theme-tint)] text-xs font-semibold cursor-pointer"
                    >
                      {offer.status === 'Thank-you' ? 'Completed' : 'Advance demo status'}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2 text-[11px]">
                    {['Offered', 'Matched', 'Arranged', 'Handed over', 'Thank-you'].map((st) => (
                      <span
                        key={st}
                        className={`px-2.5 py-1 rounded-md border ${
                          offer.status === st
                            ? 'bg-[var(--color-brand-dark)] text-[var(--color-accent)] border-transparent font-semibold'
                            : 'bg-[var(--theme-bg)] border-[var(--theme-border)] text-[var(--theme-text-muted)]'
                        }`}
                      >
                        {st}
                      </span>
                    ))}
                  </div>
                  {offer.status === 'Thank-you' && (
                    <div className="p-4 rounded-xl bg-[var(--theme-tint)]/70 flex items-start gap-3 text-xs">
                      <Heart className="w-5 h-5 text-[var(--theme-primary)] shrink-0" />
                      <div>
                        <p className="font-semibold text-[var(--color-brand-dark)] dark:text-[var(--theme-text)]">
                          Thank you for keeping this item in circulation!
                        </p>
                        <p className="text-[var(--theme-text-muted)] mt-0.5">
                          This is a community thank-you card only — <strong>not a tax receipt or financial document</strong>.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* 3-STEP GIVE FLOW */}
      {tab === 'give' && (
        <div className="surface-card rounded-3xl p-6 sm:p-8 max-w-2xl space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold">Offer a donation · Step {step}/3</h2>
            <DemoBadge label="Demo flow" />
          </div>

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1">What are you donating?</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., 2 clean children's backpacks"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] text-sm"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                disabled={!title.trim()}
                onClick={() => setStep(2)}
                className="px-5 py-2.5 rounded-xl bg-[var(--color-brand-dark)] text-[var(--color-accent)] text-sm font-semibold disabled:opacity-40 cursor-pointer"
              >
                Next: Condition check
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <p className="text-sm font-semibold">Is it fit to donate?</p>
              <div className="grid grid-cols-2 gap-2.5">
                {(
                  [
                    ['clean', 'Clean & dry'],
                    ['complete', 'Complete (no missing key parts)'],
                    ['working', 'Working as intended'],
                    ['safe', 'Safe (not recalled or hazardous)'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setChecks((prev) => ({ ...prev, [key]: !prev[key] }))}
                    className={`p-3 rounded-xl border text-left text-xs font-medium flex items-center gap-2 cursor-pointer ${
                      checks[key]
                        ? 'bg-[var(--theme-tint)] border-[var(--theme-primary)]'
                        : 'bg-[var(--color-cat-hazard)]/10 border-[var(--color-cat-hazard)]/35'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              {!passesFitChecklist ? (
                <div className="p-4 rounded-2xl bg-[var(--color-cat-hazard)]/10 text-[var(--color-cat-hazard)] text-xs space-y-2">
                  <p className="font-semibold flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4" /> This item does not pass the donation checklist.
                  </p>
                  <p>To protect charities and recipients, please explore Reuse Ideas or Smart Sort disposal instead.</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveSection('reuse')}
                      className="px-3 py-1.5 rounded-lg bg-[var(--theme-surface)] text-[var(--theme-text)] font-semibold cursor-pointer"
                    >
                      Open Reuse Ideas
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSection('smart-sort')}
                      className="px-3 py-1.5 rounded-lg bg-[var(--theme-surface)] text-[var(--theme-text)] font-semibold cursor-pointer"
                    >
                      Open Smart Sort
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <input
                    value={condition}
                    onChange={(e) => setCondition(e.target.value)}
                    placeholder="Condition note"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] text-sm"
                  />
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setStep(1)} className="px-4 py-2 text-sm cursor-pointer">
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="px-5 py-2.5 rounded-xl bg-[var(--color-brand-dark)] text-[var(--color-accent)] text-sm font-semibold cursor-pointer"
                    >
                      Next: Handover
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(
                  [
                    { id: 'drop-off', label: 'Drop-off point' },
                    { id: 'pickup', label: 'Pickup window' },
                    { id: 'public-meet', label: 'Public meetup' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setHandover(opt.id)}
                    className={`p-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                      handover === opt.id
                        ? 'bg-[var(--theme-tint)] border-[var(--theme-primary)]'
                        : 'bg-[var(--theme-bg)] border-[var(--theme-border)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                placeholder="Optional handover note (keep private — no phone numbers or home addresses)."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] text-sm"
              />
              <div className="flex gap-2">
                <button type="button" onClick={() => setStep(2)} className="px-4 py-2 text-sm cursor-pointer">
                  Back
                </button>
                <button
                  type="button"
                  onClick={submitDonation}
                  className="px-5 py-2.5 rounded-xl bg-[var(--theme-primary)] text-white text-sm font-semibold cursor-pointer"
                >
                  Post demo donation offer
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* OPENSTREETMAP / LEAFLET DROP-OFF MAP */}
      {tab === 'map' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['all', 'All points'],
                  ['donation', 'Donation hubs'],
                  ['recycling', 'Recycling & HHW'],
                  ['workshop', 'Workshops'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMapFilter(id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                    mapFilter === id
                      ? 'bg-[var(--color-brand-dark)] text-[var(--color-accent)] border-transparent'
                      : 'surface-card'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <span className="text-xs text-[var(--theme-text-muted)]">
              Powered by OpenStreetMap / Leaflet (no API key) · Approximate demo locations
            </span>
          </div>

          <div
            ref={mapContainerRef}
            className="w-full h-[420px] rounded-3xl overflow-hidden border border-[var(--theme-border)] bg-[var(--theme-surface)]"
            aria-label="OpenStreetMap drop-off points"
          />
        </div>
      )}
    </div>
  );
}

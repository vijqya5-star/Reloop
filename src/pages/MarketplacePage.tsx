import React, { useMemo, useState } from 'react';
import { Plus, ShieldAlert, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { MarketplaceListing } from '../types';
import { DemoBadge } from '../components/common/DemoBadge';

export function MarketplacePage() {
  const {
    marketplace,
    addMarketplaceListing,
    deleteMarketplaceListing,
    updateMarketplaceStatus,
    pushToast,
  } = useApp();

  const [filterType, setFilterType] = useState<'all' | 'offer' | 'wanted'>('all');
  const [query, setQuery] = useState('');
  const [showPost, setShowPost] = useState(false);

  const [type, setType] = useState<'offer' | 'wanted'>('offer');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Containers & Glass');
  const [quantity, setQuantity] = useState('');
  const [condition, setCondition] = useState('Clean & reusable');
  const [area, setArea] = useState('Local neighborhood (approx.)');
  const [description, setDescription] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return marketplace.filter((m) => {
      if (filterType !== 'all' && m.type !== filterType) return false;
      if (q && !m.title.toLowerCase().includes(q) && !m.description.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [marketplace, filterType, query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addMarketplaceListing({
      type,
      title: title.trim(),
      category,
      quantity: quantity.trim() || '1 lot',
      condition,
      area,
      description: description.trim() || 'Message in app for safe pickup details.',
      availability: 'Flexible',
      ownerName: 'You (Demo)',
    });
    setTitle('');
    setQuantity('');
    setDescription('');
    setShowPost(false);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-3xl sm:text-4xl font-semibold">Reuse Marketplace</h1>
            <DemoBadge label="Demo exchange" />
          </div>
          <p className="text-sm text-[var(--theme-text-muted)] mt-1">
            Free exchange &amp; Wanted Board for leftover materials. No real exchanges happen without a connected backend.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowPost((v) => !v)}
          className="px-4 py-2.5 rounded-xl bg-[var(--color-brand-dark)] text-[var(--color-accent)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Post listing
        </button>
      </header>

      <div className="p-3.5 rounded-2xl surface-card text-xs text-[var(--theme-text-muted)] flex items-start gap-2">
        <ShieldAlert className="w-4 h-4 text-[var(--color-cat-hazard)] shrink-0 mt-0.5" />
        <span>
          <strong>Do Not List:</strong> batteries, wet paint, solvents, chemicals, aerosols, medicines, sharps, recalled gear, or damaged electrical items. Share approximate area only — never post phone numbers or street addresses.
        </span>
      </div>

      {showPost && (
        <form onSubmit={handleSubmit} className="surface-card rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-xl font-semibold">Post a free leftover or Wanted request</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select value={type} onChange={(e) => setType(e.target.value as 'offer' | 'wanted')} className="px-3 py-2 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] text-sm">
              <option value="offer">Offering free leftover</option>
              <option value="wanted">Wanted request</option>
            </select>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title (e.g., 12 glass jars)" className="sm:col-span-2 px-3 py-2 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] text-sm" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Category" className="px-3 py-2 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] text-sm" />
            <input value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="Quantity" className="px-3 py-2 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] text-sm" />
            <input value={area} onChange={(e) => setArea(e.target.value)} placeholder="Approx. area" className="px-3 py-2 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] text-sm" />
          </div>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} placeholder="Condition & safe handling notes" className="w-full px-3 py-2 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] text-sm" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowPost(false)} className="px-4 py-2 text-xs cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer">Publish (Demo)</button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--theme-surface)] border border-[var(--theme-border)]">
          {(['all', 'offer', 'wanted'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilterType(f)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                filterType === f ? 'bg-[var(--color-brand-dark)] text-[var(--color-accent)]' : 'text-[var(--theme-text-muted)]'
              }`}
            >
              {f === 'all' ? 'All listings' : f === 'offer' ? 'Free leftovers' : 'Wanted Board'}
            </button>
          ))}
        </div>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter listings…"
          className="flex-1 min-w-[200px] px-3.5 py-2 rounded-xl surface-card text-sm"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((item) => (
          <article key={item.id} className="surface-card rounded-3xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-[var(--theme-text-muted)]">
                <span>{item.type === 'wanted' ? 'Wanted' : 'Offered'} · {item.category}</span>
                <span>{item.status}</span>
              </div>
              <h2 className="font-display text-lg font-semibold leading-snug">{item.title}</h2>
              <p className="text-xs text-[var(--theme-text-muted)]">{item.description}</p>
              <p className="text-[11px] text-[var(--theme-text-muted)]">
                Qty: {item.quantity} · {item.condition} · {item.area}
              </p>
              {item.safeHandling && (
                <p className="text-[11px] text-[var(--theme-primary)]">
                  Safe handling: {item.safeHandling}
                </p>
              )}
            </div>
            <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--theme-border)]">
              <span className="text-[11px] text-[var(--theme-text-muted)]">{item.ownerName} · {item.createdAt}</span>
              <div className="flex items-center gap-1.5">
                {item.isMine && (
                  <button
                    type="button"
                    onClick={() => deleteMarketplaceListing(item.id)}
                    aria-label="Delete listing"
                    className="p-1.5 rounded-lg text-[var(--color-cat-hazard)] hover:bg-[var(--color-cat-hazard)]/10 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const flow: MarketplaceListing['status'][] = ['Offered', 'Claimed', 'Collected', 'Reused'];
                    const next = flow[(flow.indexOf(item.status) + 1) % flow.length];
                    updateMarketplaceStatus(item.id, next);
                    pushToast({ title: `Status updated to ${next} (Demo)`, tone: 'info' });
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[var(--theme-tint)] text-xs font-semibold cursor-pointer"
                >
                  {item.type === 'wanted' ? 'Offer match' : 'Express interest'}
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

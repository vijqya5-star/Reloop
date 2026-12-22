import React, { useMemo, useState } from 'react';
import { Calculator, ShoppingBag, Star, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEMO_SHOP_MAKERS, DEMO_SHOP_PRODUCTS } from '../data/demoData';
import { DemoBadge } from '../components/common/DemoBadge';
import { SafeImage } from '../components/common/MotionPrimitives';

const formatInr = (amount: number) => `₹${Math.round(amount).toLocaleString('en-IN')}`;

export function MakerShopPage() {
  const { cart, addToCart, removeFromCart, clearCart, pushToast } = useApp();

  const [tab, setTab] = useState<'shop' | 'makers' | 'sell'>('shop');
  const [category, setCategory] = useState('All');
  const [showBag, setShowBag] = useState(false);

  // Fair Price Helper
  const [materialCost, setMaterialCost] = useState(250);
  const [hours, setHours] = useState(1.5);
  const [hourlyRate, setHourlyRate] = useState(300);
  const [packaging, setPackaging] = useState(80);

  const suggestedLow = Math.round(materialCost + hours * hourlyRate + packaging);
  const suggestedHigh = Math.round(suggestedLow * 1.25);

  // 4-step seller onboarding demo
  const [sellStep, setSellStep] = useState(1);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(DEMO_SHOP_PRODUCTS.map((p) => p.category)))],
    []
  );

  const filteredProducts = useMemo(
    () =>
      category === 'All'
        ? DEMO_SHOP_PRODUCTS
        : DEMO_SHOP_PRODUCTS.filter((p) => p.category === category),
    [category]
  );

  const cartTotal = cart.reduce((sum, c) => sum + c.product.price * c.qty, 0);
  const cartCount = cart.reduce((sum, c) => sum + c.qty, 0);

  return (
    <div className="space-y-6">
      {/* Mandatory Demo Banner */}
      <div className="p-3.5 rounded-2xl bg-[var(--theme-tint)] border border-[var(--theme-primary)]/30 text-xs flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-[var(--color-brand-dark)] dark:text-[var(--theme-text)]">
          Demo mode — No real payments or orders. All 16 products and 6 makers are sample data.
        </span>
        <span className="text-[var(--theme-text-muted)]">Earnings are not guaranteed.</span>
      </div>

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold">Maker Shop</h1>
          <p className="text-sm text-[var(--theme-text-muted)] mt-1">
            Handcrafted goods made from reclaimed materials, each with its &ldquo;Made from&rdquo; story.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--theme-surface)] border border-[var(--theme-border)]">
            {(
              [
                ['shop', 'Products (16)'],
                ['makers', 'Makers (6)'],
                ['sell', 'Start selling'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  tab === id
                    ? 'bg-[var(--color-brand-dark)] text-[var(--color-accent)]'
                    : 'text-[var(--theme-text-muted)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setShowBag(true)}
            className="px-4 py-2.5 rounded-xl surface-card text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" /> Bag ({cartCount})
          </button>
        </div>
      </header>

      {/* PRODUCTS */}
      {tab === 'shop' && (
        <div className="space-y-5">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border cursor-pointer ${
                  category === cat
                    ? 'bg-[var(--color-brand-dark)] text-[var(--color-accent)] border-transparent'
                    : 'surface-card'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredProducts.map((p) => (
              <article key={p.id} className="surface-card rounded-3xl overflow-hidden flex flex-col">
                <SafeImage
                  src={p.image}
                  alt={p.title}
                  fallbackTitle={p.madeFrom}
                  className="w-full h-40 object-cover"
                />
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-[var(--theme-text-muted)]">
                      <span>{p.category}</span>
                      <span className="inline-flex items-center gap-0.5 tabular-nums">
                        <Star className="w-3 h-3 text-[var(--theme-primary)]" /> {p.rating} ({p.reviewsCount})
                      </span>
                    </div>
                    <h2 className="font-display text-base font-semibold leading-snug">{p.title}</h2>
                    <p className="text-[11px] text-[var(--theme-primary)] font-medium">{p.makerName}</p>
                    <p className="text-[11px] text-[var(--theme-text-muted)]">
                      <strong>Made from:</strong> {p.madeFrom}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[var(--theme-border)]">
                    <span className="font-display text-lg font-bold tabular-nums">{formatInr(p.price)}</span>
                    <button
                      type="button"
                      onClick={() => addToCart(p)}
                      className="px-3 py-1.5 rounded-lg bg-[var(--theme-tint)] text-xs font-semibold cursor-pointer"
                    >
                      Add to bag
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* MAKERS */}
      {tab === 'makers' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {DEMO_SHOP_MAKERS.map((m) => (
            <div key={m.id} className="surface-card rounded-3xl p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold">{m.name}</h2>
                <DemoBadge label="Demo maker" />
              </div>
              <p className="text-xs font-medium text-[var(--theme-primary)]">
                {m.specialty} · {m.city}
              </p>
              <p className="text-xs text-[var(--theme-text-muted)] leading-relaxed">{m.bio}</p>
              <p className="text-[11px] text-[var(--theme-text-muted)] tabular-nums pt-2 border-t border-[var(--theme-border)]">
                Demo completed orders: {m.completedSales}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* START SELLING + FAIR PRICE HELPER */}
      {tab === 'sell' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 surface-card rounded-3xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold">Start selling (4 steps)</h2>
              <DemoBadge label="Demo onboarding" />
            </div>
            <div className="space-y-2">
              {[
                '1. Maker profile & prohibited-items agreement (no hazardous goods)',
                '2. Material story & safety check (raw/treated disclosure)',
                '3. Payouts via payment provider hosted onboarding (we never store card or bank details)',
                '4. Publish listings with server-calculated pricing & verified-purchase reviews',
              ].map((stepLabel, idx) => (
                <button
                  key={stepLabel}
                  type="button"
                  onClick={() => setSellStep(idx + 1)}
                  className={`w-full text-left p-3.5 rounded-2xl border text-xs font-medium cursor-pointer ${
                    sellStep === idx + 1
                      ? 'bg-[var(--theme-tint)] border-[var(--theme-primary)]'
                      : 'bg-[var(--theme-bg)] border-[var(--theme-border)]'
                  }`}
                >
                  {stepLabel}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-[var(--theme-text-muted)]">
              Earnings are not guaranteed. Connect a hosted payment provider with verified webhooks before enabling real checkouts.
            </p>
          </div>

          <div className="lg:col-span-6 surface-card rounded-3xl p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold flex items-center gap-2">
              <Calculator className="w-5 h-5 text-[var(--theme-primary)]" />
              Fair Price Helper
            </h2>
            <p className="text-xs text-[var(--theme-text-muted)]">
              Estimate a fair suggested range from materials, time, and packaging — not a sales guarantee.
            </p>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span>Materials / fittings (₹)</span>
                <input type="number" min={0} value={materialCost} onChange={(e) => setMaterialCost(Number(e.target.value) || 0)} className="w-full px-3 py-2 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] tabular-nums" />
              </label>
              <label className="space-y-1">
                <span>Craft time (hours)</span>
                <input type="number" min={0} step={0.5} value={hours} onChange={(e) => setHours(Number(e.target.value) || 0)} className="w-full px-3 py-2 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] tabular-nums" />
              </label>
              <label className="space-y-1">
                <span>Labor rate (₹/hr)</span>
                <input type="number" min={0} value={hourlyRate} onChange={(e) => setHourlyRate(Number(e.target.value) || 0)} className="w-full px-3 py-2 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] tabular-nums" />
              </label>
              <label className="space-y-1">
                <span>Packaging (₹)</span>
                <input type="number" min={0} value={packaging} onChange={(e) => setPackaging(Number(e.target.value) || 0)} className="w-full px-3 py-2 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] tabular-nums" />
              </label>
            </div>
            <div className="p-4 rounded-2xl bg-[var(--color-brand-dark)] text-white">
              <p className="text-xs text-white/75">Suggested price range</p>
              <p className="font-display text-3xl font-bold text-[var(--color-accent)] tabular-nums mt-1">
                {formatInr(suggestedLow)} – {formatInr(suggestedHigh)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Bag Drawer */}
      {showBag && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-end" onClick={() => setShowBag(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm bg-[var(--theme-surface)] h-full p-6 flex flex-col justify-between shadow-2xl">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-2xl font-semibold">Demo bag</h2>
                <button type="button" onClick={() => setShowBag(false)} className="p-2 rounded-xl hover:bg-[var(--theme-bg)] cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
              {cart.length === 0 ? (
                <p className="text-sm text-[var(--theme-text-muted)]">Your demo bag is empty.</p>
              ) : (
                <div className="space-y-3">
                  {cart.map(({ product, qty }) => (
                    <div key={product.id} className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--theme-border)] text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{product.title}</p>
                        <p className="text-[var(--theme-text-muted)] tabular-nums">{qty} × {formatInr(product.price)}</p>
                      </div>
                      <button type="button" onClick={() => removeFromCart(product.id)} className="text-[var(--color-cat-hazard)] cursor-pointer">
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="space-y-3 pt-4 border-t border-[var(--theme-border)]">
              <div className="flex justify-between font-semibold tabular-nums">
                <span>Demo subtotal</span>
                <span>{formatInr(cartTotal)}</span>
              </div>
              <p className="text-[11px] text-[var(--theme-text-muted)]">
                No payment provider is connected in demo mode. No card data is collected.
              </p>
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={() => {
                  clearCart();
                  setShowBag(false);
                  pushToast({ title: 'Demo checkout completed', description: 'No real charge or order occurred.', tone: 'info' });
                }}
                className="w-full py-3 rounded-xl bg-[var(--color-brand-dark)] text-[var(--color-accent)] text-sm font-semibold disabled:opacity-40 cursor-pointer"
              >
                Simulate demo checkout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

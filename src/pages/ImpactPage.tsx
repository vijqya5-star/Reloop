import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, Plus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DemoBadge } from '../components/common/DemoBadge';

export function ImpactPage() {
  const {
    brand,
    ecoScore,
    streakDays,
    sortedCount,
    reusedCount,
    donatedCount,
    divertedKg,
    addDivertedKg,
  } = useApp();

  const [kgInput, setKgInput] = useState('1.0');
  const [showFormula, setShowFormula] = useState(false);

  const chartData = [
    { name: 'Sorted', count: sortedCount, points: sortedCount * 1 },
    { name: 'Reused', count: reusedCount, points: reusedCount * 3 },
    { name: 'Donated', count: donatedCount, points: donatedCount * 3 },
  ];

  const treeStage = ecoScore < 10 ? 'Seed' : ecoScore < 25 ? 'Sapling' : 'Thriving Tree';

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-3xl sm:text-4xl font-semibold">Impact &amp; {brand.appName} Score</h1>
            <DemoBadge label="Demo data" />
          </div>
          <p className="text-sm text-[var(--theme-text-muted)] mt-1">
            Transparent tracking of your actions — no invented CO₂ or money-saved estimates.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowFormula((v) => !v)}
          className="px-3.5 py-2 rounded-xl surface-card text-xs font-semibold cursor-pointer"
        >
          {showFormula ? 'Hide formula' : 'How it works'}
        </button>
      </header>

      {showFormula && (
        <div className="surface-card rounded-2xl p-5 text-xs text-[var(--theme-text-muted)] space-y-1.5">
          <p className="font-semibold text-[var(--theme-text)]">Score Formula (transparent points)</p>
          <p>· +1 point for each item saved from Smart Sort scan or search</p>
          <p>· +3 points for each saved or completed reuse project</p>
          <p>· +3 points for each donation offer logged</p>
          <p>· Waste diverted weight (kg) is strictly user-entered and never automatically converted into fabricated CO₂ or currency savings.</p>
        </div>
      )}

      <section className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="rounded-3xl p-6 bg-[var(--color-brand-dark)] text-white">
          <p className="text-xs text-white/75">{brand.appName} Score</p>
          <p className="font-display text-5xl font-bold tabular-nums text-[var(--color-accent)] mt-2">{ecoScore}</p>
          <p className="text-xs text-white/75 mt-1">{streakDays}-day streak (demo)</p>
        </div>
        <div className="surface-card rounded-3xl p-6">
          <p className="text-xs text-[var(--theme-text-muted)]">Items sorted</p>
          <p className="font-display text-4xl font-semibold tabular-nums mt-2">{sortedCount}</p>
        </div>
        <div className="surface-card rounded-3xl p-6">
          <p className="text-xs text-[var(--theme-text-muted)]">Reused &amp; donated</p>
          <p className="font-display text-4xl font-semibold tabular-nums mt-2">{reusedCount + donatedCount}</p>
        </div>
        <div className="surface-card rounded-3xl p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs text-[var(--theme-text-muted)]">User-entered diverted</p>
            <p className="font-display text-4xl font-semibold tabular-nums mt-2">{divertedKg} kg</p>
          </div>
          <div className="flex gap-1.5 mt-3">
            <input
              type="number"
              min={0.1}
              step={0.1}
              value={kgInput}
              onChange={(e) => setKgInput(e.target.value)}
              className="w-20 px-2.5 py-1 rounded-lg bg-[var(--theme-bg)] border border-[var(--theme-border)] text-xs tabular-nums"
            />
            <button
              type="button"
              onClick={() => {
                const n = Number(kgInput);
                if (Number.isFinite(n) && n > 0) addDivertedKg(n);
              }}
              className="px-2.5 py-1 rounded-lg bg-[var(--theme-primary)] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3 h-3" /> Log
            </button>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 surface-card rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-2xl font-semibold">Points breakdown</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" stroke="var(--theme-text-muted)" fontSize={12} />
                <YAxis stroke="var(--theme-text-muted)" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--theme-surface)',
                    borderColor: 'var(--theme-border)',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="points" fill="var(--theme-primary)" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Growing Loop Tree */}
        <div className="lg:col-span-5 surface-card rounded-3xl p-6 flex flex-col items-center justify-between text-center gap-4">
          <div>
            <p className="text-xs text-[var(--theme-text-muted)]">Growing Loop Tree</p>
            <h2 className="font-display text-2xl font-semibold mt-1">{treeStage}</h2>
          </div>

          <svg width="160" height="160" viewBox="0 0 160 160" aria-label={`Loop Tree stage: ${treeStage}`}>
            <ellipse cx="80" cy="138" rx="48" ry="10" fill="var(--theme-tint)" />
            <rect x="75" y={treeStage === 'Seed' ? 124 : treeStage === 'Sapling' ? 92 : 66} width="10" height={treeStage === 'Seed' ? 14 : treeStage === 'Sapling' ? 46 : 72} rx="5" fill="#6F543D" />
            {treeStage === 'Seed' && <circle cx="80" cy="118" r="10" fill="var(--theme-primary)" />}
            {treeStage === 'Sapling' && (
              <>
                <circle cx="65" cy="86" r="18" fill="var(--theme-primary)" opacity="0.85" />
                <circle cx="95" cy="84" r="16" fill="var(--color-cat-organic)" opacity="0.8" />
              </>
            )}
            {treeStage === 'Thriving Tree' && (
              <>
                <circle cx="80" cy="54" r="32" fill="var(--theme-primary)" />
                <circle cx="52" cy="74" r="22" fill="var(--color-cat-organic)" opacity="0.9" />
                <circle cx="108" cy="74" r="22" fill="var(--theme-primary)" opacity="0.88" />
                <circle cx="80" cy="40" r="10" fill="var(--color-accent)" opacity="0.7" />
              </>
            )}
          </svg>

          <button
            type="button"
            onClick={() => confetti({ particleCount: 65, spread: 60, origin: { y: 0.7 } })}
            className="px-4 py-2 rounded-xl bg-[var(--theme-tint)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Award className="w-4 h-4 text-[var(--theme-primary)]" /> Celebrate milestone
          </button>
        </div>
      </section>
    </div>
  );
}

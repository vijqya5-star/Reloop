import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  Check,
  Search,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEMO_REUSE_IDEAS } from '../data/demoData';
import type { ReuseIdea, Scenario } from '../types';
import { SafeImage } from '../components/common/MotionPrimitives';
import { DemoBadge } from '../components/common/DemoBadge';

export function ReusePage() {
  const {
    scenarios,
    activeRegion,
    savedIdeas,
    toggleSavedIdea,
    addToPassport,
    pushToast,
  } = useApp();

  const [tab, setTab] = useState<'solver' | 'ideas' | 'matcher'>('solver');
  const [selectedScenario, setSelectedScenario] = useState<Scenario>(scenarios[0]);
  const [woodChoice, setWoodChoice] = useState<string>('raw');
  const [customProblem, setCustomProblem] = useState('');
  const [aiPlan, setAiPlan] = useState<{
    title: string;
    summary: string;
    sourceTag: string;
    assumptions: string;
    safetyWarnings: string[];
    clarificationNeeded?: string;
    actions: { reuse: string[]; donate: string[]; sell: string[]; compost: string[]; dispose: string[] };
  } | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);

  // Reuse Ideas filters
  const [ideaQuery, setIdeaQuery] = useState('');
  const [zeroCostOnly, setZeroCostOnly] = useState(false);
  const [kidsOnly, setKidsOnly] = useState(false);
  const [activeIdea, setActiveIdea] = useState<ReuseIdea | null>(null);

  // Material Matcher
  const [matcherInput, setMatcherInput] = useState('wood offcuts, glass jars, fabric scraps');

  const filteredIdeas = useMemo(() => {
    const q = ideaQuery.trim().toLowerCase();
    return DEMO_REUSE_IDEAS.filter((r) => {
      if (zeroCostOnly && !r.zeroCost) return false;
      if (kidsOnly && !r.kidsFriendly) return false;
      if (q && !r.title.toLowerCase().includes(q) && !r.materials.some((m) => m.toLowerCase().includes(q))) {
        return false;
      }
      return true;
    });
  }, [ideaQuery, zeroCostOnly, kidsOnly]);

  const matcherResults = useMemo(() => {
    const tokens = matcherInput
      .toLowerCase()
      .split(/[,\s]+/)
      .map((t) => t.trim())
      .filter((t) => t.length > 2);

    const scoredScenarios = scenarios
      .map((s) => ({
        scenario: s,
        score: tokens.reduce(
          (acc, tok) =>
            acc +
            (s.title.toLowerCase().includes(tok) ||
            s.keywords.some((k) => k.toLowerCase().includes(tok))
              ? 1
              : 0),
          0
        ),
      }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);

    const scoredIdeas = DEMO_REUSE_IDEAS.map((r) => ({
      idea: r,
      score: tokens.reduce(
        (acc, tok) =>
          acc +
          (r.title.toLowerCase().includes(tok) ||
          r.materials.some((m) => m.toLowerCase().includes(tok))
            ? 1
            : 0),
        0
      ),
    }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);

    return { scoredScenarios, scoredIdeas };
  }, [matcherInput, scenarios]);

  const askAiPlanner = async () => {
    if (customProblem.trim().length < 5) return;
    setLoadingAi(true);
    setAiPlan(null);
    try {
      const res = await fetch('/api/problem-solver', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: customProblem,
          regionId: activeRegion.id,
          woodTreatment: woodChoice,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast({
          title: 'AI planner unavailable',
          description: data.message || 'Use our 12 human-written scenarios below.',
          tone: 'warning',
        });
        return;
      }
      setAiPlan(data.plan);
    } catch {
      pushToast({ title: 'Network error', description: 'Browse the built-in verified scenarios.', tone: 'error' });
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold">
            Reuse Ideas &amp; Problem Solver
          </h1>
          <p className="text-sm text-[var(--theme-text-muted)] mt-1">
            Accurate, beginner-safe guidance for everyday leftovers and 12 real-life workshop scenarios.
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--theme-surface)] border border-[var(--theme-border)]">
          {(
            [
              { id: 'solver', label: 'Problem Solver' },
              { id: 'ideas', label: 'Reuse Ideas' },
              { id: 'matcher', label: 'Material Matcher' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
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

      {/* TAB 1: REAL-LIFE PROBLEM SOLVER */}
      {tab === 'solver' && (
        <div className="space-y-6">
          <div className="surface-card rounded-3xl p-5 flex flex-col sm:flex-row gap-3">
            <input
              value={customProblem}
              onChange={(e) => setCustomProblem(e.target.value)}
              placeholder='Describe your situation (e.g., "I have raw pine offcuts and old glass sauce jars")…'
              className="flex-1 px-4 py-2.5 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] text-sm"
            />
            <button
              type="button"
              disabled={loadingAi}
              onClick={askAiPlanner}
              className="px-5 py-2.5 rounded-xl bg-[var(--color-brand-dark)] text-[var(--color-accent)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              {loadingAi ? 'Planning…' : 'Generate AI plan'}
            </button>
          </div>

          {aiPlan && (
            <div className="surface-card rounded-3xl p-6 space-y-4 border border-[var(--theme-primary)]/40">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-2xl font-semibold">{aiPlan.title}</h2>
                <DemoBadge label={aiPlan.sourceTag} />
              </div>
              <p className="text-sm text-[var(--theme-text-muted)]">{aiPlan.summary}</p>
              <p className="text-xs text-[var(--theme-text-muted)]">
                <strong>Assumptions:</strong> {aiPlan.assumptions}
              </p>
              {aiPlan.safetyWarnings?.length > 0 && (
                <div className="p-3.5 rounded-xl bg-[var(--color-cat-hazard)]/10 text-[var(--color-cat-hazard)] text-xs">
                  {aiPlan.safetyWarnings.map((w, i) => (
                    <p key={i}>· {w}</p>
                  ))}
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                {Object.entries(aiPlan.actions).map(([key, items]) => (
                  <div key={key} className="p-3.5 rounded-xl bg-[var(--theme-bg)]">
                    <p className="font-semibold capitalize mb-1">{key}</p>
                    <ul className="space-y-1 text-[var(--theme-text-muted)]">
                      {items.map((it, i) => (
                        <li key={i}>· {it}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-4 space-y-2 max-h-[600px] overflow-y-auto pr-1">
              {scenarios.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setSelectedScenario(sc)}
                  className={`w-full text-left p-3.5 rounded-2xl border transition cursor-pointer ${
                    selectedScenario.id === sc.id
                      ? 'bg-[var(--theme-tint)] border-[var(--theme-primary)]'
                      : 'surface-card hover:border-[var(--theme-primary)]/40'
                  }`}
                >
                  <p className="text-sm font-semibold">{sc.title}</p>
                  <p className="text-[11px] text-[var(--theme-text-muted)] mt-0.5">{sc.sourceTag}</p>
                </button>
              ))}
            </div>

            <div className="lg:col-span-8 surface-card rounded-3xl p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-2xl font-semibold">{selectedScenario.title}</h2>
                  <p className="text-sm text-[var(--theme-text-muted)] mt-1">{selectedScenario.summary}</p>
                </div>
                <DemoBadge label={selectedScenario.sourceTag} />
              </div>

              {/* Mandatory Wood Treatment Question for Carpenter Scenario */}
              {selectedScenario.requiresClarification && (
                <div className="p-4 rounded-2xl bg-[var(--theme-bg)] border border-[var(--theme-border)] space-y-3">
                  <p className="text-xs font-semibold">{selectedScenario.requiresClarification.question}</p>
                  <div className="flex flex-wrap gap-2">
                    {selectedScenario.requiresClarification.options.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setWoodChoice(opt.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                          woodChoice === opt.id
                            ? 'bg-[var(--color-brand-dark)] text-[var(--color-accent)] border-transparent'
                            : 'surface-card'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-[var(--theme-text-muted)]">
                    {selectedScenario.requiresClarification.options.find((o) => o.id === woodChoice)?.note}
                  </p>
                </div>
              )}

              {selectedScenario.safetyWarnings.length > 0 && (
                <div className="p-4 rounded-2xl bg-[var(--color-cat-hazard)]/10 text-[var(--color-cat-hazard)] text-xs space-y-1">
                  <p className="font-semibold flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" /> Safety notes
                  </p>
                  {selectedScenario.safetyWarnings.map((w, i) => (
                    <p key={i}>· {w}</p>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {(['reuse', 'donate', 'sell', 'compost', 'dispose'] as const).map((key) => (
                  <div key={key} className="p-4 rounded-2xl bg-[var(--theme-bg)]">
                    <p className="font-semibold capitalize text-sm mb-1.5">{key}</p>
                    <ul className="space-y-1.5 text-[var(--theme-text-muted)] leading-relaxed">
                      {selectedScenario.actions[key].map((item, i) => (
                        <li key={i}>· {item}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <p className="text-[11px] text-[var(--theme-text-muted)] pt-2 border-t border-[var(--theme-border)]">
                <strong>Assumptions:</strong> {selectedScenario.assumptions}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: REUSE IDEAS */}
      {tab === 'ideas' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[220px] relative">
              <Search className="w-4 h-4 text-[var(--theme-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={ideaQuery}
                onChange={(e) => setIdeaQuery(e.target.value)}
                placeholder="Search projects or materials…"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl surface-card text-sm"
              />
            </div>
            <button
              type="button"
              onClick={() => setZeroCostOnly((v) => !v)}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                zeroCostOnly ? 'bg-[var(--theme-tint)] border-[var(--theme-primary)]' : 'surface-card'
              }`}
            >
              Zero-cost only
            </button>
            <button
              type="button"
              onClick={() => setKidsOnly((v) => !v)}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                kidsOnly ? 'bg-[var(--theme-tint)] border-[var(--theme-primary)]' : 'surface-card'
              }`}
            >
              Family &amp; Kids mode
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredIdeas.map((idea) => {
              const saved = savedIdeas.includes(idea.id);
              return (
                <article key={idea.id} className="surface-card rounded-3xl overflow-hidden flex flex-col">
                  <SafeImage
                    src={idea.image}
                    alt={idea.title}
                    fallbackTitle={idea.category}
                    className="w-full h-36 object-cover"
                  />
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-[11px] text-[var(--theme-text-muted)]">
                        {idea.difficulty} · {idea.timeMinutes} min{idea.zeroCost ? ' · Zero cost' : ''}
                      </p>
                      <h3 className="font-display text-lg font-semibold leading-snug mt-1">
                        {idea.title}
                      </h3>
                      {idea.kidsFriendly && (
                        <p className="text-[11px] text-[var(--theme-primary)] mt-1">
                          Family-friendly {idea.supervisionNote ? '· Supervision noted' : ''}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 pt-2 border-t border-[var(--theme-border)]">
                      <button
                        type="button"
                        onClick={() => setActiveIdea(idea)}
                        className="flex-1 py-2 rounded-lg bg-[var(--theme-bg)] text-xs font-semibold cursor-pointer"
                      >
                        View guide
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSavedIdea(idea.id)}
                        aria-label={saved ? 'Unsave project' : 'Save project'}
                        className={`p-2 rounded-lg border cursor-pointer ${
                          saved ? 'bg-[var(--theme-tint)] border-[var(--theme-primary)] text-[var(--theme-primary)]' : 'border-[var(--theme-border)]'
                        }`}
                      >
                        <Bookmark className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {activeIdea && (
            <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setActiveIdea(null)}>
              <div onClick={(e) => e.stopPropagation()} className="surface-card rounded-3xl max-w-xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <DemoBadge label={activeIdea.sourceTag} />
                    <h2 className="font-display text-2xl font-semibold mt-2">{activeIdea.title}</h2>
                  </div>
                  <button type="button" onClick={() => setActiveIdea(null)} className="p-2 rounded-xl hover:bg-[var(--theme-bg)] cursor-pointer">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="text-xs space-y-3">
                  <div>
                    <p className="font-semibold">Materials</p>
                    <p className="text-[var(--theme-text-muted)] mt-0.5">{activeIdea.materials.join(', ')}</p>
                  </div>
                  <div>
                    <p className="font-semibold">Tools</p>
                    <p className="text-[var(--theme-text-muted)] mt-0.5">{activeIdea.tools.join(', ')}</p>
                  </div>
                  <div>
                    <p className="font-semibold mb-1">Steps</p>
                    <ol className="space-y-1.5 text-[var(--theme-text-muted)] list-decimal list-inside">
                      {activeIdea.steps.map((s, i) => <li key={i}>{s}</li>)}
                    </ol>
                  </div>
                  <div className="p-3 rounded-xl bg-[var(--color-cat-hazard)]/10 text-[var(--color-cat-hazard)]">
                    <strong>Safety:</strong> {activeIdea.safety}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      addToPassport({ name: activeIdea.title, stream: 'Recyclable', source: 'reuse', note: 'I made this!' });
                      setActiveIdea(null);
                    }}
                    className="w-full py-2.5 rounded-xl bg-[var(--color-brand-dark)] text-[var(--color-accent)] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-4 h-4" /> Mark &ldquo;I made this&rdquo; (+3 score)
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MATERIAL MATCHER */}
      {tab === 'matcher' && (
        <div className="space-y-5">
          <div className="surface-card rounded-3xl p-6 space-y-3">
            <h2 className="font-display text-2xl font-semibold flex items-center gap-2">
              <Wrench className="w-5 h-5 text-[var(--theme-primary)]" />
              Material Matcher
            </h2>
            <p className="text-sm text-[var(--theme-text-muted)]">
              Enter what you have on hand — separated by commas — to surface the most relevant reuse projects and scenarios first.
            </p>
            <input
              value={matcherInput}
              onChange={(e) => setMatcherInput(e.target.value)}
              placeholder="e.g., wood offcuts, denim, banana peel, jars"
              className="w-full px-4 py-3 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] text-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-3">
              <h3 className="font-display text-xl font-semibold">Matched scenarios</h3>
              {matcherResults.scoredScenarios.map(({ scenario }) => (
                <button
                  key={scenario.id}
                  type="button"
                  onClick={() => {
                    setSelectedScenario(scenario);
                    setTab('solver');
                  }}
                  className="w-full surface-card rounded-2xl p-4 text-left hover:border-[var(--theme-primary)]/40 cursor-pointer"
                >
                  <p className="text-sm font-semibold">{scenario.title}</p>
                  <p className="text-xs text-[var(--theme-text-muted)] mt-1">{scenario.summary}</p>
                </button>
              ))}
            </div>
            <div className="space-y-3">
              <h3 className="font-display text-xl font-semibold">Matched DIY projects</h3>
              {matcherResults.scoredIdeas.map(({ idea }) => (
                <button
                  key={idea.id}
                  type="button"
                  onClick={() => {
                    setActiveIdea(idea);
                    setTab('ideas');
                  }}
                  className="w-full surface-card rounded-2xl p-4 text-left hover:border-[var(--theme-primary)]/40 cursor-pointer"
                >
                  <p className="text-sm font-semibold">{idea.title}</p>
                  <p className="text-xs text-[var(--theme-text-muted)] mt-1">
                    {idea.materials.join(', ')}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

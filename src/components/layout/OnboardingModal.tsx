import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ProgressRing } from '../common/MotionPrimitives';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function OnboardingModal() {
  const {
    showOnboarding,
    setShowOnboarding,
    profile,
    updateProfile,
    regionRules,
    brand,
    pushToast,
    setActiveSection,
  } = useApp();

  const [step, setStep] = useState(1);
  const [name, setName] = useState(profile.name);
  const [regionId, setRegionId] = useState(profile.regionId);
  const [city, setCity] = useState(profile.city === 'Your neighborhood' ? '' : profile.city);
  const [postcode, setPostcode] = useState(profile.postcode);
  const [householdType, setHouseholdType] = useState(profile.householdType);
  const [recycleDays, setRecycleDays] = useState<number[]>([2, 5]);
  const [goals, setGoals] = useState<string[]>(profile.goals);

  const toggleGoal = (g: string) =>
    setGoals((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]));

  const toggleDay = (d: number) =>
    setRecycleDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));

  const finish = () => {
    const selectedRegion = regionRules.find((r) => r.id === regionId) || regionRules[0];
    updateProfile({
      name: name.trim() || 'Neighbor',
      regionId,
      country: selectedRegion.country,
      city: city.trim() || selectedRegion.name,
      postcode: postcode.trim(),
      householdType,
      goals: goals.length > 0 ? goals : ['sort'],
      onboardingDone: true,
    });
    setShowOnboarding(false);
    setStep(1);
    pushToast({
      title: `Welcome to ${brand.appName}, ${name.trim() || 'Neighbor'}`,
      description: 'First mission: scan or search one household item.',
      tone: 'success',
    });
    setActiveSection('smart-sort');
  };

  return (
    <AnimatePresence>
      {showOnboarding && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[80] bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            className="surface-card rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl relative"
            role="dialog"
            aria-label="Setup wizard"
          >
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <ProgressRing progress={step / 4} size={46} strokeWidth={5}>
                  <span className="text-xs font-bold tabular-nums">{step}/4</span>
                </ProgressRing>
                <div>
                  <h2 className="font-display text-xl font-semibold">Quick setup</h2>
                  <p className="text-xs text-[var(--theme-text-muted)]">Takes under 60 seconds · skippable</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowOnboarding(false)}
                aria-label="Skip setup wizard"
                className="p-2 rounded-xl hover:bg-[var(--theme-bg)] text-[var(--theme-text-muted)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {step === 1 && (
              <div className="space-y-4">
                <h3 className="text-base font-semibold">1. What&apos;s your general area?</h3>
                <p className="text-xs text-[var(--theme-text-muted)]">
                  Approximate only. Used to tailor general disposal guidance and bin-color notes.
                </p>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">First name or nickname</label>
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Region guidance profile</label>
                    <select
                      value={regionId}
                      onChange={(e) => setRegionId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] text-sm"
                    >
                      {regionRules.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium mb-1">City (optional)</label>
                      <input
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Portland"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Postcode (optional)</label>
                      <input
                        value={postcode}
                        onChange={(e) => setPostcode(e.target.value)}
                        placeholder="97205"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] text-sm"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <h3 className="text-base font-semibold">2. Household or space type</h3>
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      { id: 'home', label: 'Home', desc: 'Curbside bins & yard' },
                      { id: 'apartment', label: 'Apartment', desc: 'Shared chute or depot' },
                      { id: 'school', label: 'School', desc: 'Classroom & event sorting' },
                      { id: 'business', label: 'Business / Workshop', desc: 'Offcuts, boxes & cafes' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setHouseholdType(item.id)}
                      className={`p-3.5 rounded-2xl border text-left transition-colors cursor-pointer ${
                        householdType === item.id
                          ? 'bg-[var(--theme-tint)] border-[var(--theme-primary)]'
                          : 'bg-[var(--theme-bg)] border-[var(--theme-border)]'
                      }`}
                    >
                      <p className="text-sm font-semibold">{item.label}</p>
                      <p className="text-xs text-[var(--theme-text-muted)] mt-0.5">{item.desc}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <h3 className="text-base font-semibold">3. Recycling pickup days (optional)</h3>
                <p className="text-xs text-[var(--theme-text-muted)]">
                  Pick the days you put out recyclables. You can edit every waste stream in Pickup Schedule.
                </p>
                <div className="flex flex-wrap gap-2">
                  {DAYS.map((d, idx) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => toggleDay(idx)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                        recycleDays.includes(idx)
                          ? 'bg-[var(--color-brand-dark)] text-[var(--color-accent)] border-transparent'
                          : 'bg-[var(--theme-bg)] border-[var(--theme-border)]'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-4">
                <h3 className="text-base font-semibold">4. What would you like to do first?</h3>
                <div className="space-y-2">
                  {[
                    { id: 'sort', label: 'Sort waste accurately with Smart Sort' },
                    { id: 'reuse', label: 'Reuse leftovers & solve material clutter' },
                    { id: 'donate', label: 'Donate clean goods to local needs' },
                    { id: 'sell', label: 'List or buy reused crafts in Maker Shop' },
                  ].map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => toggleGoal(g.id)}
                      className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-medium cursor-pointer ${
                        goals.includes(g.id)
                          ? 'bg-[var(--theme-tint)] border-[var(--theme-primary)]'
                          : 'bg-[var(--theme-bg)] border-[var(--theme-border)]'
                      }`}
                    >
                      <span>{g.label}</span>
                      {goals.includes(g.id) && <Check className="w-4 h-4 text-[var(--theme-primary)]" />}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-[var(--theme-text-muted)]">
                  First mission ready: scan or search one household item to log your first entry.
                </p>
              </div>
            )}

            <div className="flex items-center justify-between mt-7 pt-4 border-t border-[var(--theme-border)]">
              <button
                type="button"
                onClick={() => (step > 1 ? setStep(step - 1) : setShowOnboarding(false))}
                className="px-4 py-2 text-sm font-medium text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] cursor-pointer"
              >
                {step === 1 ? 'Skip for now' : 'Back'}
              </button>
              <button
                type="button"
                onClick={() => (step < 4 ? setStep(step + 1) : finish())}
                className="px-5 py-2.5 rounded-xl bg-[var(--color-brand-dark)] text-[var(--color-accent)] text-sm font-semibold hover:opacity-95 transition cursor-pointer"
              >
                {step < 4 ? 'Continue' : 'Start my first mission'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

import React, { useMemo, useState } from 'react';
import { addDays, format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, isSameMonth } from 'date-fns';
import {
  AlertCircle,
  Calendar as CalIcon,
  Download,
  Pause,
  Play,
  Plus,
  SkipForward,
  Trash2,
  Truck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { PickupSchedule } from '../types';
import { DemoBadge } from '../components/common/DemoBadge';
import { StreamBadge } from '../components/common/StreamBadge';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function doesScheduleMatchDate(s: PickupSchedule, date: Date): boolean {
  if (s.paused) return false;
  const iso = format(date, 'yyyy-MM-dd');
  if (s.skippedDates.includes(iso)) return false;
  if (!s.daysOfWeek.includes(date.getDay())) return false;
  if (s.frequency === 'biweekly') {
    const start = new Date(`${s.startDate}T00:00:00`);
    const diffDays = Math.floor((date.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    const weekNum = Math.floor(diffDays / 7);
    return Math.abs(weekNum) % 2 === 0;
  }
  if (s.frequency === 'monthly') {
    return date.getDate() <= 7;
  }
  return true;
}

export function PickupsPage() {
  const {
    schedules,
    addSchedule,
    updateSchedule,
    deleteSchedule,
    skipScheduleDate,
    missedReports,
    reportMissedPickup,
    specialRequests,
    requestSpecialPickup,
    pushToast,
  } = useApp();

  const [view, setView] = useState<'today' | 'week' | 'month'>('week');
  const [showAdd, setShowAdd] = useState(false);
  const [newStream, setNewStream] = useState<PickupSchedule['stream']>('Recyclable');
  const [newLabel, setNewLabel] = useState('');
  const [newDays, setNewDays] = useState<number[]>([2]);
  const [newFreq, setNewFreq] = useState<PickupSchedule['frequency']>('weekly');
  const [newTime, setNewTime] = useState('19:00');

  const [missedNote, setMissedNote] = useState('');
  const [specialType, setSpecialType] = useState<'bulk' | 'ewaste'>('ewaste');
  const [specialSummary, setSpecialSummary] = useState('');
  const [specialDate, setSpecialDate] = useState(format(addDays(new Date(), 3), 'yyyy-MM-dd'));

  const today = useMemo(() => new Date(), []);

  const weekDates = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(today, i)),
    [today]
  );

  const monthDates = useMemo(() => {
    const start = startOfWeek(startOfMonth(today));
    const end = endOfWeek(endOfMonth(today));
    const days: Date[] = [];
    let cur = start;
    while (cur <= end) {
      days.push(cur);
      cur = addDays(cur, 1);
    }
    return days;
  }, [today]);

  const exportIcs = () => {
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//ReLoop//Pickup Schedule//EN',
      'CALSCALE:GREGORIAN',
    ];
    const next30 = Array.from({ length: 30 }, (_, i) => addDays(today, i));
    for (const d of next30) {
      for (const s of schedules) {
        if (doesScheduleMatchDate(s, d)) {
          const stamp = format(d, 'yyyyMMdd');
          lines.push(
            'BEGIN:VEVENT',
            `UID:${s.id}-${stamp}@reloop.local`,
            `DTSTART;VALUE=DATE:${stamp}`,
            `SUMMARY:${s.stream} pickup — ${s.label}`,
            `DESCRIPTION:User-entered pickup reminder (${s.reminderTime}). Check local rules.`,
            'END:VEVENT'
          );
        }
      }
    }
    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pickup-schedule.ics';
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ title: 'Calendar file downloaded (.ics)', description: 'Import into Google, Apple, or Outlook Calendar.', tone: 'success' });
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (newDays.length === 0) return;
    addSchedule({
      stream: newStream,
      label: newLabel.trim() || `${newStream} collection`,
      daysOfWeek: newDays,
      frequency: newFreq,
      startDate: format(today, 'yyyy-MM-dd'),
      reminderTime: newTime,
      paused: false,
      skippedDates: [],
    });
    setNewLabel('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold">Pickup Schedule</h1>
          <p className="text-sm text-[var(--theme-text-muted)] mt-1">
            User-entered schedules with evening-before demo reminders. Not live municipal truck tracking.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportIcs}
            className="px-3.5 py-2.5 rounded-xl surface-card text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export .ics
          </button>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="px-4 py-2.5 rounded-xl bg-[var(--color-brand-dark)] text-[var(--color-accent)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add stream
          </button>
        </div>
      </header>

      {/* Add Schedule Drawer */}
      {showAdd && (
        <form onSubmit={handleCreate} className="surface-card rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-xl font-semibold">New pickup schedule</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Waste stream</label>
              <select
                value={newStream}
                onChange={(e) => setNewStream(e.target.value as PickupSchedule['stream'])}
                className="w-full px-3 py-2 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] text-sm"
              >
                <option value="Recyclable">Recyclable</option>
                <option value="Organic">Organic</option>
                <option value="General">General</option>
                <option value="Electronic">Electronic</option>
                <option value="Bulk">Bulk</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Frequency</label>
              <select
                value={newFreq}
                onChange={(e) => setNewFreq(e.target.value as PickupSchedule['frequency'])}
                className="w-full px-3 py-2 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] text-sm"
              >
                <option value="weekly">Weekly</option>
                <option value="biweekly">Every 2 weeks</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Evening reminder time</label>
              <input
                type="time"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Short description</label>
            <input
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="e.g., Blue recycling bin — bottles & cardboard"
              className="w-full px-3 py-2 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">Collection day(s)</label>
            <div className="flex flex-wrap gap-2">
              {DAY_NAMES.map((d, idx) => (
                <button
                  key={d}
                  type="button"
                  onClick={() =>
                    setNewDays((prev) =>
                      prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]
                    )
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    newDays.includes(idx)
                      ? 'bg-[var(--color-brand-dark)] text-[var(--color-accent)] border-transparent'
                      : 'bg-[var(--theme-bg)] border-[var(--theme-border)]'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 text-xs font-medium cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer">
              Save schedule
            </button>
          </div>
        </form>
      )}

      {/* Calendar view switcher */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--theme-surface)] border border-[var(--theme-border)]">
          {(['today', 'week', 'month'] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                view === v
                  ? 'bg-[var(--color-brand-dark)] text-[var(--color-accent)]'
                  : 'text-[var(--theme-text-muted)]'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
        <div className="inline-flex items-center gap-2 text-xs text-[var(--theme-text-muted)]">
          <Truck className="w-4 h-4 truck-move text-[var(--theme-primary)]" />
          <DemoBadge label="Demo reminders" />
        </div>
      </div>

      {/* TODAY VIEW */}
      {view === 'today' && (
        <div className="surface-card rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-2xl font-semibold">
            {format(today, 'EEEE, MMMM d')}
          </h2>
          {schedules.filter((s) => doesScheduleMatchDate(s, today)).length > 0 ? (
            <div className="space-y-2.5">
              {schedules
                .filter((s) => doesScheduleMatchDate(s, today))
                .map((s) => (
                  <div key={s.id} className="p-4 rounded-2xl bg-[var(--theme-bg)] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <StreamBadge stream={s.stream} />
                      <span className="text-sm font-medium">{s.label}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => skipScheduleDate(s.id, format(today, 'yyyy-MM-dd'))}
                      className="text-xs font-semibold text-[var(--theme-primary)] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <SkipForward className="w-3.5 h-3.5" /> Skip once
                    </button>
                  </div>
                ))}
            </div>
          ) : (
            <p className="text-sm text-[var(--theme-text-muted)]">
              No collections scheduled for today. Check tomorrow&apos;s reminder in Week view.
            </p>
          )}
        </div>
      )}

      {/* WEEK VIEW */}
      {view === 'week' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
          {weekDates.map((d) => {
            const iso = format(d, 'yyyy-MM-dd');
            const matches = schedules.filter((s) => doesScheduleMatchDate(s, d));
            const isToday = format(d, 'yyyy-MM-dd') === format(today, 'yyyy-MM-dd');
            return (
              <div
                key={iso}
                className={`surface-card rounded-2xl p-4 flex flex-col gap-2.5 min-h-[140px] ${
                  isToday ? 'ring-1 ring-[var(--theme-primary)]' : ''
                }`}
              >
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-semibold text-[var(--theme-text-muted)]">
                    {format(d, 'EEE')}
                  </span>
                  <span className="font-display text-lg font-semibold tabular-nums">
                    {format(d, 'd')}
                  </span>
                </div>
                <div className="space-y-1.5 flex-1">
                  {matches.length === 0 ? (
                    <p className="text-[11px] text-[var(--theme-text-muted)] opacity-60">No pickup</p>
                  ) : (
                    matches.map((s) => (
                      <div key={s.id} className="space-y-1">
                        <StreamBadge stream={s.stream} size="xs" />
                        <button
                          type="button"
                          onClick={() => skipScheduleDate(s.id, iso)}
                          className="block text-[10px] text-[var(--theme-text-muted)] hover:underline cursor-pointer"
                        >
                          Skip date
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MONTH VIEW */}
      {view === 'month' && (
        <div className="surface-card rounded-3xl p-4 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-xl font-semibold flex items-center gap-2">
              <CalIcon className="w-4.5 h-4.5 text-[var(--theme-primary)]" />
              {format(today, 'MMMM yyyy')}
            </h2>
          </div>
          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-[var(--theme-text-muted)] mb-2">
            {DAY_NAMES.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {monthDates.map((d) => {
              const matches = schedules.filter((s) => doesScheduleMatchDate(s, d));
              const inMonth = isSameMonth(d, today);
              return (
                <div
                  key={d.toISOString()}
                  className={`min-h-[68px] p-1.5 rounded-xl border border-[var(--theme-border)] text-left ${
                    inMonth ? 'bg-[var(--theme-bg)]/60' : 'opacity-40'
                  }`}
                >
                  <span className="text-[11px] font-semibold tabular-nums">{format(d, 'd')}</span>
                  <div className="mt-1 space-y-1">
                    {matches.slice(0, 2).map((s) => (
                      <div key={s.id} className="truncate text-[9px] font-semibold text-[var(--theme-primary)]">
                        · {s.stream}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Manage Recurring Streams */}
      <section className="space-y-3">
        <h2 className="font-display text-2xl font-semibold">Your recurring streams</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {schedules.map((s) => (
            <div key={s.id} className="surface-card rounded-2xl p-4 flex items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <StreamBadge stream={s.stream} size="xs" />
                  {s.paused && <span className="text-[11px] text-[var(--theme-text-muted)]">Paused</span>}
                </div>
                <p className="text-sm font-medium truncate">{s.label}</p>
                <p className="text-xs text-[var(--theme-text-muted)]">
                  {s.daysOfWeek.map((d) => DAY_NAMES[d]).join(', ')} · {s.frequency} · Remind {s.reminderTime}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => updateSchedule(s.id, { paused: !s.paused })}
                  aria-label={s.paused ? 'Resume schedule' : 'Pause schedule'}
                  className="p-2 rounded-lg hover:bg-[var(--theme-bg)] cursor-pointer"
                >
                  {s.paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => deleteSchedule(s.id)}
                  aria-label="Delete schedule"
                  className="p-2 rounded-lg hover:bg-[var(--color-cat-hazard)]/10 text-[var(--color-cat-hazard)] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Special Pickup & Missed Pickup */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="surface-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-semibold">Special bulk / e-waste pickup</h3>
            <DemoBadge label="Demo request" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <select
              value={specialType}
              onChange={(e) => setSpecialType(e.target.value as 'bulk' | 'ewaste')}
              className="px-3 py-2 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] text-sm"
            >
              <option value="ewaste">E-waste pickup</option>
              <option value="bulk">Bulk furniture / item</option>
            </select>
            <input
              type="date"
              value={specialDate}
              onChange={(e) => setSpecialDate(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] text-sm"
            />
          </div>
          <input
            value={specialSummary}
            onChange={(e) => setSpecialSummary(e.target.value)}
            placeholder="Describe items (e.g., broken monitor, wooden chair)…"
            className="w-full px-3 py-2 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] text-sm"
          />
          <button
            type="button"
            onClick={() => {
              if (!specialSummary.trim()) return;
              requestSpecialPickup(specialType, specialSummary.trim(), specialDate);
              setSpecialSummary('');
            }}
            className="px-4 py-2 rounded-xl bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer"
          >
            Submit demo request
          </button>
          {specialRequests.length > 0 && (
            <div className="pt-2 space-y-1.5 text-xs text-[var(--theme-text-muted)]">
              {specialRequests.slice(0, 3).map((r) => (
                <p key={r.id}>· {r.type.toUpperCase()} — {r.itemSummary} ({r.preferredDate}) · {r.status}</p>
              ))}
            </div>
          )}
        </div>

        <div className="surface-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-semibold flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-[var(--color-cat-hazard)]" />
              Report missed pickup
            </h3>
            <DemoBadge label="Local record" />
          </div>
          <input
            value={missedNote}
            onChange={(e) => setMissedNote(e.target.value)}
            placeholder="Optional note (e.g., blue recycling bin set out by 07:00)…"
            className="w-full px-3 py-2 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] text-sm"
          />
          <button
            type="button"
            onClick={() => {
              reportMissedPickup('Recycling / scheduled pickup', format(today, 'yyyy-MM-dd'), missedNote || 'Missed collection reported by user.');
              setMissedNote('');
            }}
            className="px-4 py-2 rounded-xl bg-[var(--color-cat-hazard)] text-white text-xs font-semibold cursor-pointer"
          >
            Create missed pickup record
          </button>
          {missedReports.length > 0 && (
            <div className="pt-2 space-y-1.5 text-xs text-[var(--theme-text-muted)]">
              {missedReports.slice(0, 3).map((m) => (
                <p key={m.id}>· {m.date}: {m.note}</p>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

import React, { useState } from 'react';
import { Calendar, Printer, Users } from 'lucide-react';
import {
  DEMO_COMMUNITY_CHALLENGES,
  DEMO_EVENTS,
  DEMO_LOOP_STORIES,
  DEMO_WORKSHEETS,
} from '../data/demoData';
import { DemoBadge } from '../components/common/DemoBadge';
import { useApp } from '../context/AppContext';

export function CommunityPage() {
  const { pushToast } = useApp();
  const [joined, setJoined] = useState<string[]>(['ch-1']);
  const [rsvps, setRsvps] = useState<string[]>([]);
  const [teacherMode, setTeacherMode] = useState(false);

  const toggleJoin = (id: string) => {
    setJoined((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
    pushToast({ title: 'Challenge status updated (Demo)', tone: 'success' });
  };

  const toggleRsvp = (id: string) => {
    setRsvps((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
    pushToast({ title: 'RSVP updated (Demo)', tone: 'info' });
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-3xl sm:text-4xl font-semibold">Community</h1>
            <DemoBadge label="Demo data" />
          </div>
          <p className="text-sm text-[var(--theme-text-muted)] mt-1">
            Challenges, repair events, moderated Loop Stories, and printable classroom kits.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setTeacherMode((v) => !v)}
          className={`px-4 py-2.5 rounded-xl text-xs font-semibold border cursor-pointer ${
            teacherMode
              ? 'bg-[var(--color-brand-dark)] text-[var(--color-accent)] border-transparent'
              : 'surface-card'
          }`}
        >
          {teacherMode ? 'Teacher Mode: On' : 'Enable Teacher Mode'}
        </button>
      </header>

      {teacherMode && (
        <section className="surface-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="font-display text-2xl font-semibold">Teacher Mode &amp; Classroom Kits</h2>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-xl bg-[var(--theme-tint)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Print worksheets
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {DEMO_WORKSHEETS.map((ws) => (
              <div key={ws.id} className="p-4 rounded-2xl bg-[var(--theme-bg)] border border-[var(--theme-border)]">
                <p className="text-sm font-semibold">{ws.title}</p>
                <p className="text-xs text-[var(--theme-text-muted)] mt-1">
                  {ws.duration} · {ws.focus}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Challenges */}
      <section className="space-y-3">
        <h2 className="font-display text-2xl font-semibold">Active challenges</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {DEMO_COMMUNITY_CHALLENGES.map((ch) => {
            const isJoined = joined.includes(ch.id);
            return (
              <div key={ch.id} className="surface-card rounded-3xl p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <p className="text-xs text-[var(--theme-text-muted)]">{ch.period} · +{ch.points} pts</p>
                  <h3 className="font-display text-xl font-semibold">{ch.title}</h3>
                  <p className="text-xs text-[var(--theme-text-muted)]">{ch.goal}</p>
                  <p className="text-[11px] text-[var(--theme-text-muted)] flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" /> {ch.participants} demo participants
                  </p>
                </div>
                <div className="space-y-2">
                  <div className="h-2 rounded-full bg-[var(--theme-bg)] overflow-hidden">
                    <div className="h-full rounded-full bg-[var(--theme-primary)]" style={{ width: `${ch.progress}%` }} />
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleJoin(ch.id)}
                    className={`w-full py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                      isJoined ? 'bg-[var(--theme-tint)] text-[var(--color-brand-dark)] dark:text-[var(--theme-text)]' : 'bg-[var(--color-brand-dark)] text-[var(--color-accent)]'
                    }`}
                  >
                    {isJoined ? 'Joined (Demo)' : 'Join challenge'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Events */}
      <section className="space-y-3">
        <h2 className="font-display text-2xl font-semibold">Upcoming local events</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {DEMO_EVENTS.map((ev) => {
            const going = rsvps.includes(ev.id);
            return (
              <div key={ev.id} className="surface-card rounded-3xl p-5 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <p className="text-xs text-[var(--theme-primary)] font-medium flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" /> {ev.date}
                  </p>
                  <h3 className="font-display text-lg font-semibold">{ev.title}</h3>
                  <p className="text-xs text-[var(--theme-text-muted)]">{ev.area}</p>
                  <p className="text-xs text-[var(--theme-text-muted)]">{ev.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleRsvp(ev.id)}
                  className="py-2 rounded-xl surface-card text-xs font-semibold cursor-pointer hover:border-[var(--theme-primary)]/50"
                >
                  {going ? 'Going (Demo RSVP)' : 'RSVP (Demo)'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Loop Stories */}
      <section className="space-y-3">
        <h2 className="font-display text-2xl font-semibold">Loop Stories</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {DEMO_LOOP_STORIES.map((st) => (
            <div key={st.id} className="surface-card rounded-3xl p-6 space-y-2">
              <p className="text-xs text-[var(--theme-text-muted)]">{st.author} · {st.tag}</p>
              <h3 className="font-display text-xl font-semibold">{st.title}</h3>
              <p className="text-xs text-[var(--theme-text-muted)]"><strong>Before:</strong> {st.before}</p>
              <p className="text-xs text-[var(--theme-text-muted)]"><strong>After:</strong> {st.after}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

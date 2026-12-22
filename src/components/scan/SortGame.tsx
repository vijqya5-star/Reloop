import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { motion } from 'framer-motion';
import { RotateCcw, Trophy } from 'lucide-react';
import type { WasteStream } from '../../types';
import { AnimatedBinIcon, STREAM_META } from '../common/StreamBadge';
import { useApp } from '../../context/AppContext';

const GAME_ITEMS: Array<{ name: string; correct: WasteStream; explanation: string }> = [
  { name: 'Banana peel', correct: 'Organic', explanation: 'Food scraps belong in organic or compost bins.' },
  { name: 'AA battery', correct: 'Hazardous', explanation: 'Never toss batteries in household bins — use a battery drop-off.' },
  { name: 'Clean glass bottle', correct: 'Recyclable', explanation: 'Empty, rinse, remove cap, and recycle glass.' },
  { name: 'Chip packet (foil)', correct: 'General', explanation: 'Multi-layer foil snack bags go in general waste unless a specialist drop-off exists.' },
  { name: 'Old phone charger', correct: 'Electronic', explanation: 'Cables and chargers go to e-waste drop-offs, never curbside bins.' },
  { name: 'Paint can with paint', correct: 'Hazardous', explanation: 'Liquid paint is hazardous waste — take sealed to an HHW depot.' },
  { name: 'Plastic water bottle', correct: 'Recyclable', explanation: 'Empty, rinse, replace cap per local rule, and place in recycling.' },
  { name: 'Coffee grounds', correct: 'Organic', explanation: 'Used coffee grounds are rich nitrogen material for composting.' },
];

const BINS: WasteStream[] = ['Recyclable', 'Organic', 'Electronic', 'General', 'Hazardous'];

export function SortGame() {
  const { playSoftSound } = useApp();
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [openBin, setOpenBin] = useState<WasteStream | null>(null);
  const [feedback, setFeedback] = useState<{ correct: boolean; text: string } | null>(null);
  const [finished, setFinished] = useState(false);

  const current = GAME_ITEMS[index];

  const handleDrop = (bin: WasteStream) => {
    if (finished || feedback) return;
    setOpenBin(bin);
    const isCorrect = bin === current.correct;
    if (isCorrect) {
      setScore((s) => s + 1);
      playSoftSound('success');
    } else {
      playSoftSound('tap');
    }
    setFeedback({
      correct: isCorrect,
      text: isCorrect
        ? `Correct! ${current.explanation}`
        : `Not quite — ${current.name} belongs in ${current.correct}. ${current.explanation}`,
    });

    setTimeout(() => {
      setOpenBin(null);
      setFeedback(null);
      if (index + 1 >= GAME_ITEMS.length) {
        setFinished(true);
        if (score + (isCorrect ? 1 : 0) >= 6) {
          confetti({ particleCount: 70, spread: 60, origin: { y: 0.7 } });
        }
      } else {
        setIndex((i) => i + 1);
      }
    }, 1500);
  };

  const reset = () => {
    setIndex(0);
    setScore(0);
    setFeedback(null);
    setFinished(false);
    setOpenBin(null);
  };

  if (finished) {
    return (
      <div className="surface-card rounded-3xl p-8 text-center space-y-4">
        <Trophy className="w-10 h-10 text-[var(--theme-primary)] mx-auto" />
        <h3 className="font-display text-3xl font-semibold">
          You scored {score} / {GAME_ITEMS.length}
        </h3>
        <p className="text-sm text-[var(--theme-text-muted)] max-w-md mx-auto">
          Always double-check hazardous items like batteries and liquid paint — keeping them out of regular bins protects workers and trucks.
        </p>
        <button
          type="button"
          onClick={reset}
          className="px-5 py-2.5 rounded-xl bg-[var(--color-brand-dark)] text-[var(--color-accent)] font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Play again
        </button>
      </div>
    );
  }

  return (
    <div className="surface-card rounded-3xl p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-2xl font-semibold">Sort Game</h3>
          <p className="text-xs text-[var(--theme-text-muted)]">
            Drag the item or tap the matching bin.
          </p>
        </div>
        <span className="text-sm font-semibold tabular-nums text-[var(--theme-primary)]">
          Score: {score} · Item {index + 1}/{GAME_ITEMS.length}
        </span>
      </div>

      {/* Active draggable card */}
      <div className="flex flex-col items-center justify-center py-6 rounded-2xl bg-[var(--theme-bg)] border border-dashed border-[var(--theme-border)]">
        <motion.div
          key={current.name}
          draggable
          onDragStart={(e) => {
            const dt = (e as unknown as React.DragEvent).dataTransfer;
            dt?.setData('text/plain', current.name);
          }}
          initial={{ opacity: 0, scale: 0.9, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="px-6 py-4 rounded-2xl surface-card shadow-md text-center cursor-grab active:cursor-grabbing"
        >
          <p className="text-xs text-[var(--theme-text-muted)]">Where does this go?</p>
          <p className="font-display text-2xl font-semibold mt-1">{current.name}</p>
        </motion.div>

        {feedback && (
          <motion.p
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className={`mt-4 max-w-md text-center text-xs font-medium px-4 py-2 rounded-xl ${
              feedback.correct
                ? 'bg-[var(--color-cat-organic)]/15 text-[var(--color-cat-organic)]'
                : 'bg-[var(--color-cat-hazard)]/15 text-[var(--color-cat-hazard)]'
            }`}
          >
            {feedback.text}
          </motion.p>
        )}
      </div>

      {/* 5 Animated bins */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {BINS.map((bin) => {
          const meta = STREAM_META[bin];
          return (
            <button
              key={bin}
              type="button"
              onClick={() => handleDrop(bin)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleDrop(bin);
              }}
              className="flex flex-col items-center gap-2 p-4 rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface)] hover:border-[var(--theme-primary)] transition cursor-pointer"
            >
              <AnimatedBinIcon stream={bin} open={openBin === bin} size={46} />
              <span className="text-xs font-semibold" style={{ color: meta.colorVar }}>
                {meta.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

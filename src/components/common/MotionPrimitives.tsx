import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';

export function AmbientBackground() {
  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden z-0"
      aria-hidden="true"
    >
      {/* Topographic loop contour ribbons (unique botanical print layer) */}
      <svg
        className="ambient-drift absolute -top-28 -right-24 w-[680px] h-[680px] opacity-90"
        viewBox="0 0 600 600"
        fill="none"
        style={{ animationDuration: '28s' }}
      >
        <path
          d="M110 310C80 185 170 72 308 82C450 92 528 205 502 332C476 462 342 526 226 488C152 464 128 386 110 310Z"
          stroke="var(--contour-stroke)"
          strokeWidth="1.5"
        />
        <path
          d="M158 308C136 210 206 122 310 130C418 138 476 224 456 322C436 420 332 470 242 440C186 422 172 366 158 308Z"
          stroke="var(--contour-stroke)"
          strokeWidth="1.25"
          strokeDasharray="6 10"
        />
        <path
          d="M206 306C190 236 240 176 312 180C386 184 426 246 410 314C396 382 324 416 262 394C224 380 214 344 206 306Z"
          stroke="var(--contour-stroke)"
          strokeWidth="1.2"
        />
      </svg>

      <svg
        className="ambient-drift absolute -bottom-36 -left-28 w-[620px] h-[620px] opacity-85"
        viewBox="0 0 600 600"
        fill="none"
        style={{ animationDuration: '34s', animationDelay: '-9s' }}
      >
        <ellipse
          cx="300"
          cy="300"
          rx="235"
          ry="170"
          transform="rotate(-18 300 300)"
          stroke="var(--contour-stroke)"
          strokeWidth="1.4"
        />
        <ellipse
          cx="300"
          cy="300"
          rx="185"
          ry="128"
          transform="rotate(-14 300 300)"
          stroke="var(--contour-stroke)"
          strokeWidth="1.15"
          strokeDasharray="4 12"
        />
        <ellipse
          cx="300"
          cy="300"
          rx="132"
          ry="88"
          transform="rotate(-10 300 300)"
          stroke="var(--contour-stroke)"
          strokeWidth="1.1"
        />
      </svg>

      {/* Multi-hue sculpted mist pools (soft eco-tech aurora) */}
      <div
        className="ambient-drift absolute -top-28 -left-20 w-[460px] h-[460px] rounded-full blur-[90px] opacity-[0.34] dark:opacity-[0.20]"
        style={{ backgroundColor: 'var(--color-accent)' }}
      />
      <div
        className="ambient-drift absolute top-[22%] -right-24 w-[420px] h-[420px] rounded-full blur-[95px] opacity-[0.22] dark:opacity-[0.18]"
        style={{
          backgroundColor: 'var(--color-cat-recycle)',
          animationDelay: '-6s',
        }}
      />
      <div
        className="ambient-drift absolute -bottom-24 right-[18%] w-[440px] h-[440px] rounded-full blur-[95px] opacity-[0.24] dark:opacity-[0.16]"
        style={{
          backgroundColor: 'var(--theme-primary)',
          animationDelay: '-11s',
        }}
      />
      <div
        className="ambient-drift absolute bottom-[12%] -left-16 w-[340px] h-[340px] rounded-full blur-[88px] opacity-[0.16] dark:opacity-[0.13]"
        style={{
          backgroundColor: 'var(--color-cat-electronic)',
          animationDelay: '-15s',
        }}
      />

      {/* Sparse falling leaf silhouettes */}
      {[14, 52, 84].map((leftPct, i) => (
        <svg
          key={leftPct}
          viewBox="0 0 24 24"
          className="leaf-fall absolute w-4 h-4 opacity-0"
          style={{
            left: `${leftPct}%`,
            animationDelay: `${i * 7}s`,
            animationDuration: `${22 + i * 5}s`,
            color: 'var(--theme-primary)',
          }}
        >
          <path
            fill="currentColor"
            fillOpacity="0.48"
            d="M17 8C8 10 5.9 16.17 3.82 21.34L5.71 22l1-2.3A4.49 4.49 0 0 0 8 20c4 0 8-3.5 9-12Z"
          />
        </svg>
      ))}
    </div>
  );
}

export function LoopDivider({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-4 my-6 ${className}`} aria-hidden="true">
      <div className="h-px flex-1 bg-[var(--theme-border)]" />
      <svg width="26" height="16" viewBox="0 0 26 16" fill="none">
        <path
          d="M2 8C5 2 10 2 13 8C16 14 21 14 24 8"
          stroke="var(--theme-primary)"
          strokeWidth="1.6"
          strokeOpacity="0.55"
          strokeLinecap="round"
        />
      </svg>
      <div className="h-px flex-1 bg-[var(--theme-border)]" />
    </div>
  );
}

export function ProgressRing({
  progress,
  size = 84,
  strokeWidth = 7,
  color = 'var(--theme-primary)',
  children,
}: {
  progress: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  children?: React.ReactNode;
}) {
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(1, progress));
  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--theme-border)"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: circ * (1 - clamped) }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {children}
      </div>
    </div>
  );
}

export function MagneticButton({
  children,
  className = '',
  onClick,
  type = 'button',
  disabled = false,
  ariaLabel,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  ariaLabel?: string;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      aria-label={ariaLabel}
      onClick={onClick}
      animate={{ x: offset.x, y: offset.y }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 320, damping: 20 }}
      onMouseMove={(e) => {
        if (!ref.current || disabled) return;
        const rect = ref.current.getBoundingClientRect();
        const x = (e.clientX - (rect.left + rect.width / 2)) * 0.14;
        const y = (e.clientY - (rect.top + rect.height / 2)) * 0.14;
        setOffset({ x, y });
      }}
      onMouseLeave={() => setOffset({ x: 0, y: 0 })}
      className={className}
    >
      {children}
    </motion.button>
  );
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle,
}: {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-[var(--theme-tint)] via-[var(--theme-surface)] to-[var(--theme-bg)] border border-[var(--theme-border)] ${className}`}
      >
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none" className="opacity-55 mb-2" aria-hidden="true">
          <path d="M7 18C4 15 5 9 10 7.5C15 6 20 8.5 22 13C19 16 15.5 18.5 12 20.5C10.2 21.5 8.5 19.5 7 18Z" stroke="var(--theme-primary)" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span className="text-xs font-medium text-[var(--theme-text-muted)] line-clamp-2">
          {fallbackTitle}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
}

import React from 'react';
import {
  AlertTriangle,
  Cpu,
  Leaf,
  Recycle,
  Trash2,
} from 'lucide-react';
import { motion } from 'framer-motion';
import type { WasteStream } from '../../types';

export const STREAM_META: Record<
  WasteStream,
  {
    label: string;
    colorVar: string;
    bgClass: string;
    textClass: string;
    borderClass: string;
    Icon: React.FC<{ className?: string }>;
  }
> = {
  Recyclable: {
    label: 'Recyclable',
    colorVar: 'var(--color-cat-recycle)',
    bgClass: 'bg-[var(--color-cat-recycle)]/12',
    textClass: 'text-[var(--color-cat-recycle)]',
    borderClass: 'border-[var(--color-cat-recycle)]/30',
    Icon: Recycle,
  },
  Organic: {
    label: 'Organic',
    colorVar: 'var(--color-cat-organic)',
    bgClass: 'bg-[var(--color-cat-organic)]/12',
    textClass: 'text-[var(--color-cat-organic)]',
    borderClass: 'border-[var(--color-cat-organic)]/30',
    Icon: Leaf,
  },
  Electronic: {
    label: 'Electronic',
    colorVar: 'var(--color-cat-electronic)',
    bgClass: 'bg-[var(--color-cat-electronic)]/12',
    textClass: 'text-[var(--color-cat-electronic)]',
    borderClass: 'border-[var(--color-cat-electronic)]/30',
    Icon: Cpu,
  },
  General: {
    label: 'General',
    colorVar: 'var(--color-cat-general)',
    bgClass: 'bg-[var(--color-cat-general)]/14',
    textClass: 'text-[var(--color-cat-general)]',
    borderClass: 'border-[var(--color-cat-general)]/30',
    Icon: Trash2,
  },
  Hazardous: {
    label: 'Hazardous',
    colorVar: 'var(--color-cat-hazard)',
    bgClass: 'bg-[var(--color-cat-hazard)]/14',
    textClass: 'text-[var(--color-cat-hazard)]',
    borderClass: 'border-[var(--color-cat-hazard)]/35',
    Icon: AlertTriangle,
  },
};

export function StreamBadge({
  stream,
  size = 'sm',
}: {
  stream: WasteStream | 'Bulk';
  size?: 'xs' | 'sm' | 'md';
}) {
  const key: WasteStream = stream === 'Bulk' ? 'General' : stream;
  const meta = STREAM_META[key];
  const Icon = meta.Icon;
  const label = stream === 'Bulk' ? 'Bulk pickup' : meta.label;

  const sizeClass =
    size === 'xs'
      ? 'text-[11px] px-2 py-0.5 gap-1'
      : size === 'md'
      ? 'text-sm px-3 py-1.5 gap-2 font-semibold'
      : 'text-xs px-2.5 py-1 gap-1.5 font-medium';

  return (
    <span
      className={`inline-flex items-center rounded-md border whitespace-nowrap shrink-0 ${meta.bgClass} ${meta.textClass} ${meta.borderClass} ${sizeClass}`}
    >
      <Icon className={size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5'} />
      <span>{label}</span>
    </span>
  );
}

/**
 * Waste-category bin SVG icon with animated opening lid.
 */
export function AnimatedBinIcon({
  stream,
  open = false,
  size = 44,
}: {
  stream: WasteStream;
  open?: boolean;
  size?: number;
}) {
  const meta = STREAM_META[stream];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-label={`${meta.label} bin`}
      className="shrink-0 overflow-visible"
    >
      <motion.g
        style={{ transformOrigin: '10px 14px' }}
        animate={open ? { rotate: -38, y: -2 } : { rotate: 0, y: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 18 }}
      >
        <rect x="8" y="10" width="32" height="5" rx="2.5" fill={meta.colorVar} />
        <rect x="19" y="6" width="10" height="4" rx="2" fill={meta.colorVar} opacity="0.8" />
      </motion.g>
      <path
        d="M11 17H37L34.5 41C34.2 42.7 32.8 44 31.1 44H16.9C15.2 44 13.8 42.7 13.5 41L11 17Z"
        fill={meta.colorVar}
        fillOpacity="0.18"
        stroke={meta.colorVar}
        strokeWidth="2.2"
      />
      <line x1="20" y1="23" x2="20.6" y2="38" stroke={meta.colorVar} strokeWidth="2" strokeLinecap="round" opacity="0.7" />
      <line x1="28" y1="23" x2="27.4" y2="38" stroke={meta.colorVar} strokeWidth="2" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

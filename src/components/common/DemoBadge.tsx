import React from 'react';

export function DemoBadge({ label = 'Demo data', className = '' }: { label?: string; className?: string }) {
  return (
    <span
      className={`inline-flex items-center text-[11px] font-medium tracking-tight text-[var(--theme-text-muted)] border border-[var(--theme-border)] bg-[var(--theme-surface)]/70 rounded px-1.5 py-0.5 whitespace-nowrap shrink-0 ${className}`}
    >
      {label}
    </span>
  );
}

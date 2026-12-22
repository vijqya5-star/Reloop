import React from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';

interface BrandLogoProps {
  variant?: 'light' | 'dark' | 'icon';
  animate?: boolean;
  className?: string;
  size?: number;
}

/**
 * Animated loop-into-leaf brand mark with arrowhead.
 * Reads live wordmark from AppContext brand config.
 */
export function BrandLogo({
  variant = 'dark',
  animate = true,
  className = '',
  size = 32,
}: BrandLogoProps) {
  const { brand } = useApp();
  const strokeColor = variant === 'light' ? 'var(--color-accent)' : 'var(--theme-primary)';
  const textColor =
    variant === 'light' ? 'text-white' : 'text-[var(--theme-text)]';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none shrink-0 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Soft loop curving into a leaf silhouette */}
        <motion.path
          d="M11 26C6.5 22 6.8 14 13.5 11.2C20.5 8.2 28 11.5 31.5 18C27.5 21.5 22.8 25 18 28.5C15.8 30.1 13.2 28 11 26Z"
          stroke={strokeColor}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={animate ? { pathLength: 0, opacity: 0.4 } : false}
          animate={animate ? { pathLength: 1, opacity: 1 } : undefined}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        />
        {/* Leaf central vein looping outward */}
        <motion.path
          d="M14 25C18.5 22 23 19.5 28 17.8"
          stroke="currentColor"
          strokeOpacity={0.38}
          strokeWidth="1.6"
          strokeLinecap="round"
          initial={animate ? { pathLength: 0 } : false}
          animate={animate ? { pathLength: 1 } : undefined}
          transition={{ duration: 0.8, delay: 0.35 }}
        />
        {/* Small directional arrowhead completing the loop */}
        <motion.path
          d="M8.5 17.5L10.5 22.2L15 20.5"
          stroke={strokeColor}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={animate ? { opacity: 0, scale: 0.8 } : false}
          animate={animate ? { opacity: 1, scale: 1 } : undefined}
          transition={{ duration: 0.35, delay: 0.75 }}
        />
      </svg>
      {variant !== 'icon' && (
        <span
          className={`font-display font-semibold tracking-tight text-xl whitespace-nowrap ${textColor}`}
        >
          {brand.wordmark || brand.appName}
        </span>
      )}
    </span>
  );
}

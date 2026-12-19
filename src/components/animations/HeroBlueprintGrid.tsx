import React from 'react';

export interface HeroBlueprintGridProps {
  variant?: 'light' | 'dark';
}

/**
 * Pure-CSS, zero-blur technical blueprint dot grid + subtle radial lighting.
 * Provides consistent architectural depth across light and dark hero sections.
 */
export function HeroBlueprintGrid({ variant = 'light' }: HeroBlueprintGridProps) {
  if (variant === 'dark') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden select-none z-0"
      >
        <div
          className="absolute inset-0 opacity-[0.14]"
          style={{
            backgroundImage: 'radial-gradient(#38BDF8 1px, transparent 1px)',
            backgroundSize: '28px 28px',
            maskImage: 'radial-gradient(ellipse 85% 75% at 50% 35%, #000 55%, transparent 100%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 85% 75% at 50% 35%, #000 55%, transparent 100%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 65% 55% at 85% 15%, rgba(56, 189, 248, 0.14), transparent 70%), radial-gradient(ellipse 55% 50% at 12% 85%, rgba(245, 158, 11, 0.08), transparent 70%)',
          }}
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none z-0"
    >
      <div
        className="absolute inset-0 opacity-[0.045]"
        style={{
          backgroundImage: 'radial-gradient(#0B1528 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          maskImage: 'radial-gradient(ellipse 90% 80% at 50% 35%, #000 55%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 90% 80% at 50% 35%, #000 55%, transparent 100%)',
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 70% 50% at 50% -10%, rgba(29, 78, 216, 0.06), transparent 70%), radial-gradient(ellipse 45% 45% at 90% 18%, rgba(245, 158, 11, 0.05), transparent 70%)',
        }}
      />
    </div>
  );
}

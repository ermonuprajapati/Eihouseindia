import React from 'react';
import { cn } from '@/lib/utils';

export interface HeroBlueprintGridProps {
  variant?: 'light' | 'dark';
  className?: string;
}

/**
 * Pure-CSS, zero-blur dual-scale CAD/PCB architectural blueprint grid + subtle radial lighting.
 * Provides crisp high-tech depth across light and dark full-bleed hero sections.
 */
export function HeroBlueprintGrid({ variant = 'light', className }: HeroBlueprintGridProps) {
  if (variant === 'dark') {
    return (
      <div
        aria-hidden="true"
        className={cn('pointer-events-none absolute inset-0 overflow-hidden select-none z-0', className)}
      >
        {/* Major CAD grid lines (84px) */}
        <div
          className="absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(56, 189, 248, 0.55) 1px, transparent 1px), linear-gradient(to bottom, rgba(56, 189, 248, 0.55) 1px, transparent 1px)',
            backgroundSize: '84px 84px',
            maskImage: 'radial-gradient(ellipse 90% 80% at 50% 35%, #000 50%, transparent 100%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 90% 80% at 50% 35%, #000 50%, transparent 100%)',
          }}
        />
        {/* Minor precision dot matrix (28px) */}
        <div
          className="absolute inset-0 opacity-[0.18]"
          style={{
            backgroundImage: 'radial-gradient(#38BDF8 1px, transparent 1px)',
            backgroundSize: '28px 28px',
            maskImage: 'radial-gradient(ellipse 85% 75% at 50% 35%, #000 50%, transparent 100%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 85% 75% at 50% 35%, #000 50%, transparent 100%)',
          }}
        />
        {/* Atmospheric radial telemetry lighting */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 65% 55% at 85% 15%, rgba(56, 189, 248, 0.16), transparent 70%), radial-gradient(ellipse 55% 50% at 12% 85%, rgba(245, 158, 11, 0.09), transparent 70%)',
          }}
        />
        {/* Top specular hairline */}
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sky-400/35 to-transparent" />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 overflow-hidden select-none z-0', className)}
    >
      {/* Major CAD grid lines (84px) */}
      <div
        className="absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #0B1528 1px, transparent 1px), linear-gradient(to bottom, #0B1528 1px, transparent 1px)',
          backgroundSize: '84px 84px',
          maskImage: 'radial-gradient(ellipse 92% 85% at 50% 35%, #000 50%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 92% 85% at 50% 35%, #000 50%, transparent 100%)',
        }}
      />
      {/* Minor precision dot matrix (28px) */}
      <div
        className="absolute inset-0 opacity-[0.055]"
        style={{
          backgroundImage: 'radial-gradient(#0B1528 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          maskImage: 'radial-gradient(ellipse 90% 80% at 50% 35%, #000 50%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 90% 80% at 50% 35%, #000 50%, transparent 100%)',
        }}
      />
      {/* Subtle overhead ambient studio lighting */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 70% 50% at 50% -10%, rgba(29, 78, 216, 0.065), transparent 70%), radial-gradient(ellipse 45% 45% at 90% 18%, rgba(245, 158, 11, 0.055), transparent 70%)',
        }}
      />
    </div>
  );
}

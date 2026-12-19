import React from 'react';
import Image from 'next/image';
import { cn } from '@/lib/utils';

export interface HeroVisualFrameProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  theme?: 'light' | 'dark';
  aspectClass?: string;
  sizes?: string;
  className?: string;
  footerClassName?: string;
  children?: React.ReactNode;
}

/**
 * Pure-CSS, zero-JS full-bleed dark-navy architectural hero visual card.
 * Features edge-to-edge photography, top specular highlight, subtle precision
 * corner reticles, navy depth vignette, and an optional bottom telemetry bar.
 */
export function HeroVisualFrame({
  src,
  alt,
  width,
  height,
  theme = 'light',
  aspectClass = 'aspect-[4/3]',
  sizes = '(max-width: 1024px) 100vw, 45vw',
  className,
  footerClassName,
  children,
}: HeroVisualFrameProps) {
  const isDark = theme === 'dark';

  return (
    <div className={cn('relative group w-full', className)}>
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute -inset-3 rounded-[2rem] blur-2xl transition-opacity duration-500',
          isDark
            ? 'bg-gradient-to-tr from-sky-500/20 via-cyan-400/10 to-amber-500/10'
            : 'bg-gradient-to-tr from-[#0B1528]/20 via-blue-500/10 to-indigo-500/10'
        )}
      />

      <div
        className={cn(
          'relative overflow-hidden rounded-2xl transition-shadow duration-300',
          isDark
            ? 'bg-[#070D18] border border-white/15 shadow-[0_24px_60px_rgba(0,0,0,0.45)] group-hover:shadow-[0_28px_70px_rgba(0,0,0,0.55)] ring-1 ring-white/10'
            : 'bg-[#0B1528] border border-slate-200/80 shadow-[0_24px_60px_-15px_rgba(11,21,40,0.28)] group-hover:shadow-[0_28px_70px_-15px_rgba(11,21,40,0.36)] ring-1 ring-[#0B1528]/10'
        )}
      >
        {/* Top specular hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-20 h-px bg-gradient-to-r from-transparent via-sky-400/45 to-transparent"
        />

        <div
          className={cn(
            'relative overflow-hidden',
            isDark ? 'bg-[#070D18]' : 'bg-[#0B1528]',
            aspectClass
          )}
        >
          <Image
            src={src}
            alt={alt}
            width={width}
            height={height}
            priority
            fetchPriority="high"
            sizes={sizes}
            className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.02]"
          />

          {/* Edge depth vignette */}
          <div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-0 bg-gradient-to-t via-transparent to-transparent',
              isDark
                ? 'from-[#070D18]/55 via-[#070D18]/10'
                : 'from-[#0B1528]/75 via-[#0B1528]/15'
            )}
          />

          {/* Subtle precision optical corner reticles */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 z-10 opacity-70 transition-opacity duration-300 group-hover:opacity-100"
          >
            <span className="absolute top-0 left-0 h-3 w-3 border-t border-l border-sky-400/50 rounded-tl-xs" />
            <span className="absolute top-0 right-0 h-3 w-3 border-t border-r border-sky-400/50 rounded-tr-xs" />
            <span className="absolute bottom-0 left-0 h-3 w-3 border-b border-l border-amber-400/45 rounded-bl-xs" />
            <span className="absolute bottom-0 right-0 h-3 w-3 border-b border-r border-amber-400/45 rounded-br-xs" />
          </div>
        </div>

        {children && (
          <div
            className={cn(
              'px-5 py-4 bg-[#0B1528] border-t border-white/10 text-white',
              footerClassName
            )}
          >
            {children}
          </div>
        )}
      </div>
    </div>
  );
}

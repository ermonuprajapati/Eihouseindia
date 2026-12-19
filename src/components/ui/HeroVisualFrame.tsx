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
 * Matches EI House's #0B1528 brand palette with edge-to-edge photography,
 * subtle navy depth vignette, and an optional bottom telemetry/caption bar.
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
          'pointer-events-none absolute -inset-3 rounded-[2rem] blur-2xl',
          isDark
            ? 'bg-gradient-to-tr from-blue-500/20 via-cyan-400/10 to-indigo-500/15'
            : 'bg-gradient-to-tr from-[#0B1528]/15 via-blue-500/10 to-indigo-500/10'
        )}
      />

      <div
        className={cn(
          'relative overflow-hidden rounded-2xl transition-shadow duration-300',
          isDark
            ? 'bg-[#070D18] border border-white/15 shadow-[0_24px_60px_rgba(0,0,0,0.45)] ring-1 ring-white/10'
            : 'bg-[#0B1528] border border-slate-200/80 shadow-[0_24px_60px_-15px_rgba(11,21,40,0.28)] ring-1 ring-[#0B1528]/10'
        )}
      >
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
          <div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-0 bg-gradient-to-t via-transparent to-transparent',
              isDark
                ? 'from-[#070D18]/50 via-[#070D18]/10'
                : 'from-[#0B1528]/75 via-[#0B1528]/15'
            )}
          />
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

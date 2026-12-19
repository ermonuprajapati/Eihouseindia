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
  children?: React.ReactNode;
}

/**
 * Pure-CSS, zero-JS hero visual showcase pedestal/bezel with subtle ambient glow
 * and inner depth vignette for balanced, enterprise-grade hero photography.
 */
export function HeroVisualFrame({
  src,
  alt,
  width,
  height,
  theme = 'light',
  aspectClass = 'aspect-[16/10]',
  sizes = '(max-width: 1024px) 100vw, 45vw',
  className,
  children,
}: HeroVisualFrameProps) {
  const isDark = theme === 'dark';

  return (
    <div className={cn('relative group w-full', className)}>
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute -inset-2 rounded-[2rem] blur-2xl',
          isDark
            ? 'bg-gradient-to-tr from-blue-500/20 via-cyan-400/10 to-indigo-500/15'
            : 'bg-gradient-to-tr from-blue-500/10 via-sky-400/5 to-indigo-500/10'
        )}
      />

      <div
        className={cn(
          'relative rounded-3xl p-2.5',
          isDark
            ? 'border border-white/15 bg-white/[0.05] shadow-[0_24px_60px_rgba(0,0,0,0.45)] backdrop-blur-md ring-1 ring-white/10'
            : 'border border-slate-200/80 bg-white/95 shadow-[0_20px_50px_rgba(15,23,42,0.08)] ring-1 ring-slate-900/5'
        )}
      >
        <div
          className={cn(
            'relative overflow-hidden rounded-2xl',
            isDark ? 'bg-[#070D18]' : 'bg-slate-950',
            aspectClass
          )}
        >
          <Image
            src={src}
            alt={alt}
            width={width}
            height={height}
            priority
            sizes={sizes}
            className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.02]"
          />
          <div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset bg-gradient-to-t via-transparent to-transparent',
              isDark
                ? 'ring-white/10 from-[#070D18]/40'
                : 'ring-black/10 from-slate-950/20'
            )}
          />
        </div>

        {children}
      </div>
    </div>
  );
}

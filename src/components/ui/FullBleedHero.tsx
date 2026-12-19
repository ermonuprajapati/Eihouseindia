import React from 'react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { HeroBlueprintGrid } from '@/components/animations/HeroBlueprintGrid';

export interface FullBleedHeroProps {
  imageSrc: string;
  imageAlt: string;
  children: React.ReactNode;
  sizes?: string;
  contentClassName?: string;
  imageClassName?: string;
  className?: string;
}

/**
 * Seamless, full-bleed dark-navy (#0B1528) hero section where the domain image
 * fades organically into the hero background via directional CSS scrims.
 * Pure CSS / zero JS runtime overhead with compact above-the-fold proportions.
 */
export function FullBleedHero({
  imageSrc,
  imageAlt,
  children,
  sizes = '100vw',
  contentClassName,
  imageClassName,
  className,
}: FullBleedHeroProps) {
  return (
    <section
      className={cn(
        'relative overflow-hidden bg-[#0B1528] text-white border-b border-white/10 py-10 sm:py-14',
        className
      )}
    >
      {/* Seamless Right-Weighted Background Image Layer */}
      <Image
        src={imageSrc}
        alt={imageAlt}
        fill
        priority
        fetchPriority="high"
        sizes={sizes}
        className={cn('object-cover object-center lg:object-right opacity-65', imageClassName)}
      />

      {/* Multi-Layer Directional Fade Scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B1528] via-[#0B1528]/85 to-[#0B1528]/15"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1528] via-transparent to-[#0B1528]/35"
      />

      {/* Subtle Engineering Grid Overlay */}
      <HeroBlueprintGrid variant="dark" className="opacity-45" />

      {/* Subtle bottom inner shadow & razor-thin 1px architectural highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#070D18]/45 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#F59E0B]/40 to-transparent"
      />

      {/* Crisp Foreground Content */}
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className={cn('max-w-2xl', contentClassName)}>{children}</div>
      </div>
    </section>
  );
}

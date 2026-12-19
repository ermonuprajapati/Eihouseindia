import React from 'react';
import { HeroBlueprintGrid } from '@/components/animations/HeroBlueprintGrid';

export interface PolicyPageHeaderProps {
  title: string;
  subtitle: string;
}

/**
 * Shared compact dark-navy header band for policy, compliance, and legal pages.
 */
export function PolicyPageHeader({ title, subtitle }: PolicyPageHeaderProps) {
  return (
    <section className="relative overflow-hidden border-b border-white/10 bg-[#0B1528] text-white py-10 sm:py-12">
      <HeroBlueprintGrid variant="dark" className="opacity-45" />
      <div className="relative z-10 mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8 space-y-2">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-[-0.025em]">
          {title}
        </h1>
        <p className="text-sm sm:text-base text-slate-300">{subtitle}</p>
      </div>
    </section>
  );
}

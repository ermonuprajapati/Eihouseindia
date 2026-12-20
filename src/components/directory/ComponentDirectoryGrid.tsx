'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  X,
  SlidersHorizontal,
  Cpu,
  Zap,
  Shield,
  Gauge,
  BatteryCharging,
  ToggleLeft,
  Lightbulb,
  Waves,
  CircuitBoard,
  Cable,
  Radar,
  Microchip,
  Layers,
  Activity,
  ArrowUpRight,
  CircleDot,
  Sparkles,
  Grid2X2,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type DirectoryDomain =
  | 'Passives & Magnetics'
  | 'Semiconductors'
  | 'Embedded & Sensing'
  | 'Power & Industrial';

export type DirectoryIconKey =
  | 'resistors'
  | 'capacitors'
  | 'diodes'
  | 'transistors'
  | 'mosfets'
  | 'ics'
  | 'mcus'
  | 'sensors'
  | 'connectors'
  | 'dev-boards'
  | 'inductors'
  | 'thyristors'
  | 'opto'
  | 'switches'
  | 'batteries'
  | 'protection'
  | 'motors';

export interface ComponentCategoryEntry {
  index: string;
  id: string;
  name: string;
  slugPill: string;
  domain: DirectoryDomain;
  iconKey: DirectoryIconKey;
  description: string;
  specs: readonly [string, string, string, string, string];
  keywords?: string;
}

const ICON_MAP: Record<DirectoryIconKey, LucideIcon> = {
  resistors: SlidersHorizontal,
  capacitors: Layers,
  diodes: ArrowUpRight,
  transistors: Activity,
  mosfets: Zap,
  ics: Microchip,
  mcus: Cpu,
  sensors: Radar,
  connectors: Cable,
  'dev-boards': CircuitBoard,
  inductors: Waves,
  thyristors: Sparkles,
  opto: Lightbulb,
  switches: ToggleLeft,
  batteries: BatteryCharging,
  protection: Shield,
  motors: Gauge,
};

const DOMAIN_FILTERS: readonly ('All' | DirectoryDomain)[] = [
  'All',
  'Passives & Magnetics',
  'Semiconductors',
  'Embedded & Sensing',
  'Power & Industrial',
];

interface ComponentDirectoryGridProps {
  categories: readonly ComponentCategoryEntry[];
}

/**
 * Interactive search and domain-filtered 17-category bento grid for `/components`.
 */
export function ComponentDirectoryGrid({ categories }: ComponentDirectoryGridProps) {
  const [query, setQuery] = useState('');
  const [activeDomain, setActiveDomain] = useState<'All' | DirectoryDomain>('All');

  const domainCounts = useMemo(() => {
    const counts: Record<'All' | DirectoryDomain, number> = {
      All: categories.length,
      'Passives & Magnetics': 0,
      Semiconductors: 0,
      'Embedded & Sensing': 0,
      'Power & Industrial': 0,
    };
    for (const item of categories) {
      counts[item.domain] += 1;
    }
    return counts;
  }, [categories]);

  const filteredCategories = useMemo(() => {
    const q = query.trim().toLowerCase();
    return categories.filter((item) => {
      if (activeDomain !== 'All' && item.domain !== activeDomain) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        item.index,
        item.name,
        item.slugPill,
        item.domain,
        item.description,
        ...item.specs,
        item.keywords || '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [categories, activeDomain, query]);

  return (
    <div className="space-y-8">
      {/* Interactive Search & Domain Filter Bar */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1 min-w-0">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search category, family, or spec (e.g. SiC, RISC-V, ESR, Optocoupler, VFD)..."
              aria-label="Search electronics component categories and specifications"
              className="w-full rounded-xl border border-slate-200 bg-[#FAFBFD] pl-10 pr-10 py-2.5 text-sm text-[#0B1528] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear component search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>

          <div className="flex items-center justify-between md:justify-end gap-2 text-xs font-mono text-slate-500 shrink-0">
            <Grid2X2 className="h-3.5 w-3.5 text-[#1D4ED8]" />
            <span>
              Showing <strong className="text-[#0B1528]">{filteredCategories.length}</strong> of{' '}
              {categories.length}
            </span>
          </div>
        </div>

        {/* Domain Filter Chips */}
        <div
          role="group"
          aria-label="Filter component categories by engineering domain"
          className="flex flex-wrap items-center gap-2"
        >
          {DOMAIN_FILTERS.map((domain) => {
            const isSelected = activeDomain === domain;
            const label = domain === 'All' ? `All (${domainCounts.All})` : `${domain} (${domainCounts[domain]})`;
            return (
              <button
                key={domain}
                type="button"
                onClick={() => setActiveDomain(domain)}
                aria-pressed={isSelected}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                  isSelected
                    ? 'border-[#05080F] bg-[#05080F] text-white shadow-xs'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                }`}
              >
                <CircleDot
                  aria-hidden="true"
                  className={`h-3 w-3 ${isSelected ? 'text-[#F59E0B]' : 'text-slate-400'}`}
                />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 17-Category Responsive Bento Grid */}
      {filteredCategories.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-3">
          <p className="font-display text-lg font-semibold text-[#0B1528]">
            No matching engineering categories found
          </p>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Try searching for keywords like <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">MOSFET</code>,{' '}
            <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">RISC-V</code>,{' '}
            <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">ESR</code>, or reset the domain filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setActiveDomain('All');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#05080F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B1528] transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredCategories.map((item) => {
            const Icon = ICON_MAP[item.iconKey];
            return (
              <article
                key={item.id}
                id={item.id}
                className="group rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md flex flex-col justify-between gap-4 scroll-mt-24"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        aria-hidden="true"
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#05080F] text-[#F59E0B] border border-slate-800"
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-semibold text-[#1D4ED8]">
                            {item.index}
                          </span>
                          <span className="text-[11px] font-medium text-slate-400 truncate">
                            {item.domain}
                          </span>
                        </div>
                        <h3 className="font-display text-lg font-bold text-[#0B1528] leading-snug break-words">
                          {item.name}
                        </h3>
                      </div>
                    </div>

                    <code className="shrink-0 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-500">
                      {item.slugPill}
                    </code>
                  </div>

                  <p className="text-sm text-slate-600 leading-relaxed">{item.description}</p>
                </div>

                <div className="space-y-3 border-t border-slate-100 pt-3.5">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                      Parametric Specification Fields
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {item.specs.map((spec) => (
                        <span
                          key={spec}
                          className="rounded-md border border-slate-200/90 bg-[#FAFBFD] px-2 py-0.5 font-mono text-[11px] text-slate-700"
                        >
                          {spec}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 text-xs">
                    <Link
                      href="/engineering-lab"
                      className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:underline"
                    >
                      <span>Simulate in Lab</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      href="/category/electronics-components"
                      className="text-slate-500 hover:text-[#0B1528] hover:underline"
                    >
                      Design Notes
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

import React, { type ReactNode } from 'react';
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { ArrowRight, ChevronRight, Clock, Globe } from 'lucide-react';
import { HeroBlueprintGrid } from '@/components/animations/HeroBlueprintGrid';
import { SITE_CONFIG } from '@/config/site';
import { cn } from '@/lib/utils';
import type { LegalSectionNavItem } from './LegalTocSidebar';

export interface LegalTrustHighlight {
  icon: LucideIcon;
  title: string;
  detail: string;
}

export const LEGAL_SUITE_LINKS = [
  { label: 'Privacy Policy', shortLabel: 'Privacy', href: '/privacy-policy' },
  { label: 'Terms & Conditions', shortLabel: 'Terms', href: '/terms' },
  { label: 'Cookie Policy', shortLabel: 'Cookies', href: '/cookie-policy' },
  { label: 'Refund Policy', shortLabel: 'Refunds', href: '/refund-policy' },
  { label: 'Shipping & Delivery', shortLabel: 'Shipping', href: '/shipping-policy' },
  { label: 'Disclaimer', shortLabel: 'Disclaimer', href: '/disclaimer' },
  { label: 'Community Guidelines', shortLabel: 'Guidelines', href: '/community-guidelines' },
] as const;

export interface LegalHeroProps {
  currentPath: string;
  breadcrumbLabel: string;
  badgeIcon: LucideIcon;
  badgeLabel: string;
  lastUpdatedLabel: string;
  sectionCount: number;
  title: string;
  description: ReactNode;
  trustHighlights: readonly LegalTrustHighlight[];
}

/**
 * Tight, executive Obsidian Studio hero shared across the 7-page Legal Suite.
 */
export function LegalHero({
  currentPath,
  breadcrumbLabel,
  badgeIcon: BadgeIcon,
  badgeLabel,
  lastUpdatedLabel,
  sectionCount,
  title,
  description,
  trustHighlights,
}: LegalHeroProps) {
  return (
    <section className="relative overflow-hidden border-b border-white/10 bg-[#05080F] text-white py-7 sm:py-9">
      <HeroBlueprintGrid variant="dark" className="opacity-40" />

      {/* Crisp dark radial ambient depth (CSS only) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -right-24 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(29,78,216,0.18)_0%,transparent_70%)] blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(245,158,11,0.09)_0%,transparent_70%)] blur-2xl"
      />

      {/* Subtle 1px bottom gradient hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#1D4ED8]/40 to-transparent"
      />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 space-y-4">
        {/* Compact Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-400">
          <Link href="/" className="hover:text-white transition-colors">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-600 shrink-0" />
          <span className="text-slate-400">Legal &amp; Policies</span>
          <ChevronRight className="h-3.5 w-3.5 text-slate-600 shrink-0" />
          <span className="font-medium text-slate-200 truncate">{breadcrumbLabel}</span>
          <span className="sr-only">{currentPath}</span>
        </nav>

        <div className="max-w-3xl space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-0.5 text-xs font-semibold text-amber-300">
              <BadgeIcon className="h-3.5 w-3.5 text-[#F59E0B]" />
              <span>{badgeLabel}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] border border-white/15 px-3 py-0.5 font-mono text-xs text-slate-200">
              <Clock className="h-3.5 w-3.5 text-[#F59E0B]" />
              {lastUpdatedLabel}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.04] border border-white/10 px-2.5 py-0.5 font-mono text-[11px] text-slate-300">
              <Globe className="h-3 w-3 text-sky-400" />
              <span>
                {sectionCount} Sections &middot; {SITE_CONFIG.entity.country}
              </span>
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-[-0.025em]">
            {title}
          </h1>

          <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed max-w-2xl">
            {description}
          </p>
        </div>

        {/* Uniform-Height 4-Card Quick Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-stretch pt-1">
          {trustHighlights.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="h-full rounded-xl border border-white/10 bg-white/[0.04] hover:border-white/20 backdrop-blur-xs p-3.5 flex flex-col gap-1.5 transition-colors"
              >
                <div className="flex items-center gap-2 font-mono text-xs font-semibold text-white">
                  <Icon className="h-4 w-4 text-[#F59E0B] shrink-0" />
                  <span>{item.title}</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{item.detail}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export interface LegalSectionBlockProps {
  id: string;
  icon: LucideIcon;
  title: string;
  children: ReactNode;
}

/**
 * Editorial reading section with uniform spacing, dark icon badge, comfortable leading-7 prose, and sticky scroll offset.
 */
export function LegalSectionBlock({ id, icon: Icon, title, children }: LegalSectionBlockProps) {
  return (
    <section id={id} className="py-7 first:pt-0 last:pb-0 scroll-mt-24 space-y-4">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#05080F] text-[#F59E0B] border border-slate-800"
        >
          <Icon className="h-4 w-4" />
        </span>
        <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B1528] tracking-[-0.015em]">
          {title}
        </h2>
      </div>
      <div className="space-y-4 text-sm sm:text-[15px] text-slate-700 leading-7">
        {children}
      </div>
    </section>
  );
}

export interface LegalMobileTocProps {
  ariaLabel: string;
  sections: readonly LegalSectionNavItem[];
}

export function LegalMobileToc({ ariaLabel, sections }: LegalMobileTocProps) {
  return (
    <nav
      aria-label={ariaLabel}
      className="lg:hidden mb-8 rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs print:hidden"
    >
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Table of Contents
        </p>
        <span className="font-mono text-[11px] text-slate-400">{sections.length} Sections</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {sections.map((sec) => (
          <a
            key={sec.id}
            href={`#${sec.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-[#0B1528] hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <span className="font-mono text-[11px] text-slate-500">{sec.number}</span>
            <span>{sec.label}</span>
          </a>
        ))}
      </div>
    </nav>
  );
}

export function LegalRelatedPoliciesCard({ currentPath }: { currentPath: string }) {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs space-y-2.5 print:hidden">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        Related Legal Pages
      </p>
      <ul className="space-y-1 text-xs">
        {LEGAL_SUITE_LINKS.filter((item) => item.href !== currentPath).map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="inline-flex items-center gap-1.5 text-slate-700 hover:text-[#1D4ED8] hover:underline py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded"
            >
              <ArrowRight className="h-3 w-3 text-slate-400 shrink-0" />
              <span>{item.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Compact pill-link strip at the bottom of the reading column linking across the other 6 policy pages + /contact.
 */
export function LegalBottomCrossNav({ currentPath }: { currentPath: string }) {
  const otherPolicies = LEGAL_SUITE_LINKS.filter((item) => item.href !== currentPath);

  return (
    <nav
      aria-label="Explore other legal and policy pages"
      className="pt-7 mt-2 space-y-3 print:hidden"
    >
      <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        Explore Full Legal &amp; Compliance Suite
      </p>
      <div className="flex flex-wrap gap-2">
        {otherPolicies.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-[#FAFBFD] px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-[#1D4ED8]/45 hover:bg-white hover:text-[#1D4ED8] transition-colors'
            )}
          >
            <span>{item.label}</span>
          </Link>
        ))}
        <Link
          href="/contact"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#05080F] bg-[#05080F] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] hover:border-[#1D4ED8] transition-colors"
        >
          <span>Contact Us</span>
          <ArrowRight className="h-3 w-3 text-[#F59E0B]" />
        </Link>
      </div>
    </nav>
  );
}

export interface LegalContactBannerProps {
  eyebrow: string;
  heading: string;
  children: ReactNode;
  footerNote: ReactNode;
}

/**
 * Unified Obsidian Studio dark contact card placed inside the final Contact section of each legal page.
 */
export function LegalContactBanner({
  eyebrow,
  heading,
  children,
  footerNote,
}: LegalContactBannerProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#05080F] text-white p-6 space-y-4 shadow-sm">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#1D4ED8]/60 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(29,78,216,0.16)_0%,transparent_70%)] blur-2xl"
      />
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#F59E0B]">
            {eyebrow}
          </p>
          <h3 className="font-display text-lg font-bold text-white">{heading}</h3>
          {children}
        </div>
        <Link
          href="/contact"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#F59E0B] px-4 py-2 text-xs font-semibold text-[#05080F] hover:bg-amber-400 transition-colors shrink-0 ei-btn-glow"
        >
          <span>Contact Page</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="relative z-10 rounded-xl border border-white/10 bg-white/[0.04] p-4 text-xs sm:text-sm text-slate-200">
        {footerNote}
      </div>
    </div>
  );
}

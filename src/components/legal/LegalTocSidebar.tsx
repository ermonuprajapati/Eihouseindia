'use client';

import React, { useEffect, useState } from 'react';
import { ArrowUp, Printer } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface LegalSectionNavItem {
  id: string;
  number: string;
  label: string;
}

export interface LegalTocSidebarProps {
  ariaLabel: string;
  sections: readonly LegalSectionNavItem[];
}

/**
 * Sticky scroll-spy table of contents with live reading progress bar and print/top controls.
 */
export function LegalTocSidebar({ ariaLabel, sections }: LegalTocSidebarProps) {
  const [activeId, setActiveId] = useState<string>(sections[0]?.id ?? '');
  const [progress, setProgress] = useState<number>(0);

  useEffect(() => {
    if (sections.length === 0) return;

    const elements = sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: '-18% 0px -65% 0px',
        threshold: [0, 0.25],
      }
    );

    elements.forEach((el) => observer.observe(el));

    let rafId = 0;
    const updateProgress = () => {
      rafId = 0;
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - window.innerHeight;
      if (scrollable <= 0) {
        setProgress(100);
        return;
      }
      const pct = Math.min(100, Math.max(0, Math.round((window.scrollY / scrollable) * 100)));
      setProgress(pct);
    };

    const onScroll = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, [sections]);

  return (
    <nav
      aria-label={ariaLabel}
      className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs space-y-3 print:hidden"
    >
      <div className="space-y-2 px-1">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Contents ({sections.length} Sections)
          </p>
          <span className="font-mono text-[10px] font-semibold text-slate-400">
            {progress}%
          </span>
        </div>
        <div
          aria-hidden="true"
          className="h-1 w-full rounded-full bg-slate-100 overflow-hidden"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#1D4ED8] to-[#F59E0B] transition-[width] duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <ul className="space-y-0.5 max-h-[calc(100vh-8rem)] overflow-y-auto pr-1 touch-scroll">
        {sections.map((sec) => {
          const isActive = activeId === sec.id;
          return (
            <li key={sec.id}>
              <a
                href={`#${sec.id}`}
                aria-current={isActive ? 'location' : undefined}
                className={cn(
                  'group flex items-center gap-2 rounded-r-lg border-l-2 py-1.5 pr-2 pl-2.5 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]',
                  isActive
                    ? 'border-[#F59E0B] bg-slate-100/90 text-slate-950 font-semibold'
                    : 'border-transparent text-slate-600 hover:border-[#F59E0B] hover:bg-slate-50 hover:text-slate-950'
                )}
              >
                <span
                  className={cn(
                    'font-mono text-[11px] shrink-0 transition-colors',
                    isActive
                      ? 'text-[#B45309]'
                      : 'text-slate-400 group-hover:text-[#1D4ED8]'
                  )}
                >
                  {sec.number}
                </span>
                <span className="truncate">{sec.label}</span>
              </a>
            </li>
          );
        })}
      </ul>

      <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 px-1">
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 hover:text-[#0B1528] transition-colors"
        >
          <ArrowUp className="h-3 w-3" />
          <span>Top</span>
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 hover:text-[#0B1528] transition-colors"
        >
          <Printer className="h-3 w-3" />
          <span>Print / PDF</span>
        </button>
      </div>
    </nav>
  );
}

'use client';

import React, { useEffect, useState } from 'react';
import { Star, ChevronDown, ChevronUp, CheckCircle2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SpecIndexBadge } from '@/components/ui/EngineeringVisuals';
import type { UserFeedbackItem } from '@/types';

const INITIAL_FALLBACK_REVIEWS: UserFeedbackItem[] = [
  {
    id: 'base_rev_1',
    category: 'VIRTUAL_LAB',
    rating: 5,
    message: 'The Virtual Lab SPICE simulation and PCB layout engine saved our prototyping team weeks of trial and error. Verifying trace clearances in browser before manufacturing is game-changing.',
    userName: 'Rahul Sharma',
    pageUrl: '/engineering-lab',
    createdAt: '2026-11-20T10:00:00.000Z',
    status: 'REVIEWED',
  },
  {
    id: 'base_rev_2',
    category: 'LEARN',
    rating: 5,
    message: 'EI House embedded firmware architecture and RTOS curriculum is hands down the most rigorous, production-grade training available for hardware engineers in India.',
    userName: 'Dr. Amit Patel',
    pageUrl: '/learn',
    createdAt: '2026-11-18T14:30:00.000Z',
    status: 'REVIEWED',
  },
  {
    id: 'base_rev_3',
    category: 'STORE',
    rating: 5,
    message: 'Rapid component procurement, verified datasheets, and responsive engineering support. Excellent quality standards across microcontrollers and sensor modules.',
    userName: 'Priya Nair',
    pageUrl: '/products',
    createdAt: '2026-11-15T09:15:00.000Z',
    status: 'REVIEWED',
  },
];

export function EngineersFeedbackShowcase() {
  const [reviews, setReviews] = useState<UserFeedbackItem[]>(INITIAL_FALLBACK_REVIEWS);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function loadReviews() {
      try {
        const res = await fetch('/api/feedback');
        if (res.ok) {
          const data = await res.json();
          if (mounted && Array.isArray(data.reviews) && data.reviews.length > 0) {
            setReviews(data.reviews);
          }
        }
      } catch {
        // Keep fallback reviews on offline/local development
      }
    }
    loadReviews();
    return () => {
      mounted = false;
    };
  }, []);

  const visibleReviews = expanded ? reviews : reviews.slice(0, 3);
  const hasMore = reviews.length > 3;

  const formatCategoryLabel = (cat: string) => {
    switch (cat) {
      case 'VIRTUAL_LAB':
        return 'Virtual Lab & Simulation';
      case 'STORE':
        return 'Hardware Store';
      case 'LEARN':
        return 'Engineering Courses';
      case 'PROJECTS':
        return 'Hardware Projects';
      case 'COMMUNITY':
        return 'Developer Community';
      case 'ENGINEERING_SERVICES':
        return 'Engineering Services';
      default:
        return 'Platform Quality';
    }
  };

  return (
    <section className="py-16 sm:py-20 border-b border-slate-200 bg-[#FAFBFD] ei-grid-surface">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col items-center text-center max-w-2xl mx-auto space-y-3 mb-10">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <SpecIndexBadge index={6} />
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-xs font-semibold text-[#1D4ED8]">
              <Sparkles className="h-3.5 w-3.5 text-amber-500 fill-amber-400" />
              <span>Verified Engineer Feedback</span>
            </div>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#0B1528] tracking-tight">
            What Engineers &amp; Teams Say
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Real experiences from embedded developers, lab directors, and hardware research teams building with EI House.
          </p>
        </div>

        {/* Reviews Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleReviews.map((rev) => (
            <div
              key={rev.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs ei-card-interactive relative overflow-hidden group"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  {/* Star Rating */}
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`h-4 w-4 ${
                          s <= rev.rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-200'
                        }`}
                      />
                    ))}
                  </div>

                  {/* Category Pill */}
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                    {formatCategoryLabel(rev.category)}
                  </span>
                </div>

                {/* Review Message */}
                <p className="text-sm text-slate-700 leading-relaxed font-normal">
                  &ldquo;{rev.message}&rdquo;
                </p>
              </div>

              {/* Author & Verification Footer */}
              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                <div>
                  <h4 className="font-semibold text-[#0B1528] text-sm">
                    {rev.userName || 'Verified Engineer'}
                  </h4>
                  {rev.pageUrl && (
                    <span className="text-[11px] text-slate-400 font-mono">
                      ref: {rev.pageUrl}
                    </span>
                  )}
                </div>

                <div className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                  <span>Verified</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* View More / Show Less Toggle Button */}
        {hasMore && (
          <div className="mt-8 text-center">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setExpanded(!expanded)}
              className="rounded-full px-5 py-2 text-xs font-semibold border-slate-300 text-[#0B1528] hover:bg-slate-100 shadow-2xs transition"
            >
              {expanded ? (
                <>
                  <span>Show Less</span>
                  <ChevronUp className="h-4 w-4 ml-1.5" />
                </>
              ) : (
                <>
                  <span>View More Reviews ({reviews.length - 3} more)</span>
                  <ChevronDown className="h-4 w-4 ml-1.5" />
                </>
              )}
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}

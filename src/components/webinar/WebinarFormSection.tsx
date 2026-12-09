'use client';

import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Sparkles,
  Video,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DEFAULT_WEBINAR_CONFIG,
  normalizeWebinarConfig,
  sanitizeGoogleFormUrl,
  type WebinarConfig,
} from '@/modules/webinar/webinar-config';

export interface WebinarFormSectionProps {
  initialConfig?: WebinarConfig;
  variant?: 'strip' | 'hero-card' | 'sidebar-highlight';
  syncOnMount?: boolean;
}

const KEY_HIGHLIGHTS = [
  'Live Technical Walkthrough',
  'Interactive Q&A',
  'Free Registration',
] as const;

export function WebinarFormSection({
  initialConfig,
  variant = 'strip',
  syncOnMount = true,
}: WebinarFormSectionProps) {
  const [config, setConfig] = useState<WebinarConfig>(() =>
    normalizeWebinarConfig(initialConfig || DEFAULT_WEBINAR_CONFIG)
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setConfig(normalizeWebinarConfig(initialConfig || DEFAULT_WEBINAR_CONFIG));
  }, [initialConfig]);

  useEffect(() => {
    if (!syncOnMount) return;
    let active = true;
    fetch('/api/webinar', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.config) {
          setConfig(normalizeWebinarConfig(data.config));
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [syncOnMount]);

  const safeUrl = sanitizeGoogleFormUrl(config.formUrl);
  if (!config.isActive || !safeUrl) {
    return null;
  }

  const handleCopyLink = () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    navigator.clipboard
      .writeText(safeUrl)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => undefined);
  };

  if (variant === 'hero-card' || variant === 'sidebar-highlight') {
    return (
      <div
        id="webinar-registration"
        aria-label="Live Webinar Registration"
        className="rounded-2xl border-2 border-amber-300/90 bg-gradient-to-br from-amber-50/90 via-white to-blue-50/70 p-5 sm:p-6 space-y-4 shadow-lg"
      >
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#172D4D] text-[#F59E0B] flex items-center justify-center shrink-0 shadow-xs">
            <Video className="h-5 w-5" />
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 border border-amber-300/80 px-2.5 py-0.5 text-[11px] font-bold text-[#B45309] leading-tight">
            <Sparkles className="h-3 w-3 shrink-0" />
            <span>{config.dateBadge}</span>
          </span>
        </div>

        <div className="rounded-xl bg-gradient-to-r from-amber-100/95 via-amber-50/90 to-white border border-amber-300/80 border-l-4 border-l-[#F59E0B] px-3.5 py-2.5 shadow-2xs">
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#0B1528] leading-snug tracking-tight">
            {config.title}
          </h2>
        </div>

        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-4">
          {config.description}
        </p>

        <div className="flex flex-wrap gap-1.5">
          {KEY_HIGHLIGHTS.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1 rounded-full bg-white border border-slate-200 px-2.5 py-0.5 text-[11px] font-medium text-slate-700"
            >
              <CheckCircle2 className="h-3 w-3 text-emerald-600 shrink-0" />
              <span>{item}</span>
            </span>
          ))}
        </div>

        <div className="pt-1 flex flex-col gap-2">
          <Button
            asChild
            size="sm"
            className="w-full h-10 bg-[#F59E0B] hover:bg-[#D97706] text-[#0B1528] font-bold shadow-xs"
          >
            <a href={safeUrl} rel="noopener noreferrer" target="_blank">
              <span>Register on Google Form</span>
              <ExternalLink className="h-3.5 w-3.5 ml-1.5" />
            </a>
          </Button>
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0B1528] py-1 cursor-pointer transition-colors"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span className="text-emerald-700">Registration link copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy registration link</span>
              </>
            )}
          </button>
        </div>
      </div>
    );
  }

  return (
    <section
      id="webinar-registration"
      aria-label="Live Webinar Registration"
      className="py-3.5 sm:py-4 border-b border-amber-200/80 bg-gradient-to-r from-amber-50/90 via-white to-blue-50/70"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-5">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 border border-amber-300/80 px-2.5 py-0.5 text-[11px] font-bold text-[#B45309]">
                <Calendar className="h-3 w-3 shrink-0" />
                <span>{config.dateBadge}</span>
              </span>
              {KEY_HIGHLIGHTS.slice(0, 2).map((chip) => (
                <span
                  key={chip}
                  className="hidden sm:inline-flex items-center gap-1 rounded-full bg-white/90 border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                >
                  <CheckCircle2 className="h-3 w-3 text-emerald-600 shrink-0" />
                  <span>{chip}</span>
                </span>
              ))}
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-base sm:text-lg font-extrabold text-[#0B1528] leading-snug tracking-tight">
                <span className="inline-block rounded-md bg-amber-100/95 border border-amber-300/80 border-l-4 border-l-[#F59E0B] px-2.5 py-0.5 shadow-2xs">
                  {config.title}
                </span>
              </h2>
              <p className="text-xs text-slate-600 line-clamp-1">
                {config.description}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              asChild
              size="sm"
              className="bg-[#172D4D] hover:bg-[#0B1528] text-white font-semibold shadow-xs whitespace-nowrap"
            >
              <a href={safeUrl} rel="noopener noreferrer" target="_blank">
                <Video className="h-3.5 w-3.5 mr-1.5 text-[#F59E0B]" />
                <span>Register Now</span>
                <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
              </a>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopyLink}
              className="bg-white border-slate-300 text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              aria-label="Copy registration link"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

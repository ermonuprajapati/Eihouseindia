'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Filter,
  FlaskConical,
  GraduationCap,
  Layers,
  Microscope,
  Radio,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  Video,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  WEBINAR_DOMAINS,
  WEBINAR_LEVELS,
  WEBINAR_TRACK_META,
  buildGoogleCalendarUrl,
  buildIcsContent,
  formatSymposiumIstDate,
  sanitizeEventUrl,
} from '@/modules/webinar/symposium-catalog';
import type { WebinarEvent, WebinarTrack } from '@/types';

interface CountdownParts {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  started: boolean;
}

function computeCountdown(targetIso: string, nowMs: number): CountdownParts {
  const targetMs = Date.parse(targetIso);
  if (Number.isNaN(targetMs) || nowMs >= targetMs) {
    return { days: '00', hours: '00', minutes: '00', seconds: '00', started: true };
  }
  const diffSec = Math.floor((targetMs - nowMs) / 1000);
  const d = Math.floor(diffSec / 86400);
  const h = Math.floor((diffSec % 86400) / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  return {
    days: String(d).padStart(2, '0'),
    hours: String(h).padStart(2, '0'),
    minutes: String(m).padStart(2, '0'),
    seconds: String(s).padStart(2, '0'),
    started: false,
  };
}

function LiveCountdown({ targetIso }: { targetIso: string }) {
  const [countdown, setCountdown] = useState<CountdownParts | null>(null);

  useEffect(() => {
    const update = () => setCountdown(computeCountdown(targetIso, Date.now()));
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [targetIso]);

  const blocks = [
    { label: 'DAYS', value: countdown?.days ?? '--' },
    { label: 'HRS', value: countdown?.hours ?? '--' },
    { label: 'MIN', value: countdown?.minutes ?? '--' },
    { label: 'SEC', value: countdown?.seconds ?? '--' },
  ];

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-amber-300/90">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400" />
        </span>
        <span>
          {countdown?.started ? 'Session Window Open / Live' : 'Live Countdown to Broadcast'}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
        {blocks.map((block) => (
          <div
            key={block.label}
            className="rounded-xl border border-slate-700/80 bg-[#070E1C]/90 px-2.5 py-2.5 text-center shadow-inner"
          >
            <div className="font-mono text-xl sm:text-2xl font-bold tracking-tight text-white tabular-nums">
              {block.value}
            </div>
            <div className="font-mono text-[10px] font-semibold tracking-widest text-slate-400 mt-0.5">
              {block.label}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function triggerIcsDownload(event: WebinarEvent, customIcs?: string) {
  const content = customIcs || buildIcsContent(event);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${event.slug || event.id}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

interface WebinarSymposiumHubProps {
  initialEvents: WebinarEvent[];
  initialFlagship: WebinarEvent;
}

export function WebinarSymposiumHub({
  initialEvents,
  initialFlagship,
}: WebinarSymposiumHubProps) {
  const [events, setEvents] = useState<WebinarEvent[]>(initialEvents);
  const [activeTrack, setActiveTrack] = useState<'all' | WebinarTrack>('all');
  const [selectedDomain, setSelectedDomain] = useState<string>('ALL');
  const [selectedLevel, setSelectedLevel] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Selected Session Modal/Drawer (Syllabus + Native/External Registration)
  const [activeSession, setActiveSession] = useState<WebinarEvent | null>(null);
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regOrg, setRegOrg] = useState('');
  const [regRole, setRegRole] = useState('');
  const [submittingReg, setSubmittingReg] = useState(false);
  const [confirmedSessionId, setConfirmedSessionId] = useState<string | null>(null);

  // Speaker / Colloquium Proposal Modal
  const [proposalOpen, setProposalOpen] = useState(false);
  const [propName, setPropName] = useState('');
  const [propEmail, setPropEmail] = useState('');
  const [propOrg, setPropOrg] = useState('');
  const [propTopic, setPropTopic] = useState('');
  const [submittingProposal, setSubmittingProposal] = useState(false);

  const flagship = useMemo(() => {
    return events.find((e) => e.featured) || initialFlagship || events[0];
  }, [events, initialFlagship]);

  const trackCounts = useMemo(() => {
    const counts = {
      all: events.length,
      'live-webinar': 0,
      'course-bootcamp': 0,
      'innovation-research': 0,
      'scheduled-roadmap': 0,
    };
    for (const ev of events) {
      counts[ev.track] = (counts[ev.track] || 0) + 1;
    }
    return counts;
  }, [events]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((ev) => {
      if (activeTrack !== 'all' && ev.track !== activeTrack) return false;
      if (selectedDomain !== 'ALL' && ev.domain !== selectedDomain) return false;
      if (selectedLevel !== 'ALL' && ev.level !== selectedLevel) return false;
      if (!q) return true;
      return (
        ev.title.toLowerCase().includes(q) ||
        ev.subtitle.toLowerCase().includes(q) ||
        ev.description.toLowerCase().includes(q) ||
        ev.domain.toLowerCase().includes(q) ||
        ev.speakerName.toLowerCase().includes(q) ||
        ev.speakerOrg.toLowerCase().includes(q)
      );
    });
  }, [events, activeTrack, selectedDomain, selectedLevel, searchQuery]);

  const handleCopyRegistrationLink = (event: WebinarEvent) => {
    if (typeof window === 'undefined' || !navigator.clipboard) return;
    const ext = sanitizeEventUrl(event.externalRegistrationUrl);
    const shareUrl = ext || `${window.location.origin}/webinar#${encodeURIComponent(event.slug)}`;
    navigator.clipboard
      .writeText(shareUrl)
      .then(() => {
        setCopiedId(event.id);
        toast.success('Registration link copied to clipboard.');
        setTimeout(() => setCopiedId((prev) => (prev === event.id ? null : prev)), 2200);
      })
      .catch(() => toast.error('Unable to copy link in this browser.'));
  };

  const handleOpenRegistration = (event: WebinarEvent) => {
    setActiveSession(event);
    setConfirmedSessionId(null);
  };

  const handleSubmitNativeRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession) return;
    setSubmittingReg(true);
    try {
      const res = await fetch('/api/webinars/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          webinarId: activeSession.id,
          name: regName.trim(),
          email: regEmail.trim(),
          organization: regOrg.trim(),
          role: regRole.trim() || undefined,
          type: 'attendee',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || 'Could not complete registration.');
        return;
      }

      const nextCount =
        typeof data.seatsRegistered === 'number'
          ? data.seatsRegistered
          : activeSession.seatsRegistered + 1;

      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === activeSession.id ? { ...ev, seatsRegistered: nextCount } : ev
        )
      );
      setActiveSession((prev) => (prev ? { ...prev, seatsRegistered: nextCount } : prev));
      setConfirmedSessionId(activeSession.id);
      toast.success(
        data.alreadyRegistered
          ? 'Your registration is already confirmed for this session.'
          : 'Seat confirmed! Download your calendar invite below.'
      );
    } catch {
      toast.error('Network error while submitting registration.');
    } finally {
      setSubmittingReg(false);
    }
  };

  const handleSubmitProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingProposal(true);
    try {
      const res = await fetch('/api/webinars/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          webinarId: 'speaker-proposal',
          name: propName.trim(),
          email: propEmail.trim(),
          organization: propOrg.trim(),
          notes: propTopic.trim(),
          type: 'speaker_proposal',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || 'Unable to submit speaker proposal.');
        return;
      }
      toast.success('Proposal submitted! Our R&D Symposium Committee will respond shortly.');
      setProposalOpen(false);
      setPropName('');
      setPropEmail('');
      setPropOrg('');
      setPropTopic('');
    } catch {
      toast.error('Network error submitting proposal.');
    } finally {
      setSubmittingProposal(false);
    }
  };

  const flagshipExternalUrl = sanitizeEventUrl(flagship.externalRegistrationUrl);

  return (
    <div className="flex-1 bg-[#FAFBFD]">
      {/* 1. FLAGSHIP HERO STAGE */}
      <section className="relative overflow-hidden border-b border-slate-800 bg-[#060D1A] text-white">
        <Image
          src="/images/heroes/webinar-flagship-hero.webp"
          alt="EI House Live Engineering Webinars and Technical Symposium Studio"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center lg:object-[72%_center] opacity-40 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#060D1A] via-[#060D1A]/85 to-[#060D1A]/40"
        />
        {/* Technical blueprint grid backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(#38BDF8_1px,transparent_1px)] [background-size:28px_28px] opacity-[0.07]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-blue-600/20 blur-[120px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-10 h-80 w-80 rounded-full bg-amber-500/15 blur-[120px]"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Stage Copy */}
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-400/35 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  EI HOUSE Engineering Symposium &amp; Colloquium
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                  <Award className="h-3.5 w-3.5" />
                  {flagship.certificateEligible ? 'Verified Credential Eligible' : 'Open Access'}
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-tight text-white leading-[1.12] text-balance">
                {flagship.title}
              </h1>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                {flagship.subtitle}
              </p>

              {/* Schedule & Speaker Meta Row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 items-stretch">
                <div className="flex flex-col justify-between h-full rounded-xl border border-slate-800 bg-slate-900/75 px-3.5 py-3">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    Schedule (IST)
                  </p>
                  <p className="text-xs font-bold text-white mt-1 leading-snug">
                    {(() => {
                      const formatted = formatSymposiumIstDate(flagship.startDateISO);
                      const [datePart, timePart] = formatted.split(' · ');
                      return timePart ? (
                        <>
                          <span className="whitespace-nowrap block">{datePart}</span>
                          <span className="whitespace-nowrap text-amber-300 font-mono text-[11px]">{timePart}</span>
                        </>
                      ) : (
                        <span className="whitespace-nowrap">{formatted}</span>
                      );
                    })()}
                  </p>
                </div>
                <div className="flex flex-col justify-between h-full rounded-xl border border-slate-800 bg-slate-900/75 px-3.5 py-3">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    Speaker &amp; Chair
                  </p>
                  <div className="mt-1">
                    <p className="text-xs sm:text-sm font-bold text-white truncate" title={flagship.speakerName}>
                      {flagship.speakerName}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate" title={flagship.speakerOrg}>
                      {flagship.speakerOrg}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col justify-between h-full rounded-xl border border-slate-800 bg-slate-900/75 px-3.5 py-3">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    Domain &amp; Seats
                  </p>
                  <div className="mt-1">
                    <p className="text-xs sm:text-sm font-bold text-amber-300 truncate">
                      {flagship.domain}
                    </p>
                    <p className="text-[11px] font-mono text-slate-300 tabular-nums whitespace-nowrap">
                      {flagship.seatsRegistered} / {flagship.seatsTotal} reserved
                    </p>
                  </div>
                </div>
              </div>

              {/* Action CTA Row */}
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                {flagshipExternalUrl ? (
                  <Button
                    asChild
                    size="lg"
                    className="h-11 bg-[#F59E0B] hover:bg-[#D97706] text-[#0B1528] font-bold shadow-lg shadow-amber-500/20"
                  >
                    <a href={flagshipExternalUrl} target="_blank" rel="noopener noreferrer">
                      <Video className="h-4 w-4 mr-2" />
                      <span>Register Now</span>
                      <ExternalLink className="h-4 w-4 ml-1.5" />
                    </a>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="lg"
                    onClick={() => handleOpenRegistration(flagship)}
                    className="h-11 bg-[#F59E0B] hover:bg-[#D97706] text-[#0B1528] font-bold shadow-lg shadow-amber-500/20 cursor-pointer"
                  >
                    <Video className="h-4 w-4 mr-2" />
                    <span>Register Now</span>
                    <ArrowRight className="h-4 w-4 ml-1.5" />
                  </Button>
                )}

                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => handleOpenRegistration(flagship)}
                  className="h-11 border-slate-700 bg-slate-900/80 text-slate-100 hover:bg-slate-800 hover:text-white cursor-pointer"
                >
                  <Layers className="h-4 w-4 mr-2 text-blue-400" />
                  <span>View Syllabus &amp; Agenda</span>
                </Button>

                <button
                  type="button"
                  onClick={() => handleCopyRegistrationLink(flagship)}
                  className="inline-flex items-center gap-1.5 h-11 px-3.5 rounded-full border border-slate-700/80 bg-slate-900/60 hover:bg-slate-800 text-xs font-semibold text-slate-200 hover:text-white transition-colors cursor-pointer"
                >
                  {copiedId === flagship.id ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      <span className="text-emerald-300">Link Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-slate-400" />
                      <span>Copy Registration Link</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Right Column: Live Countdown + Calendar Tools */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-700/80 bg-slate-900/90 p-5 sm:p-6 shadow-2xl space-y-5 backdrop-blur-md">
                <LiveCountdown targetIso={flagship.startDateISO} />

                <div className="border-t border-slate-800 pt-4 space-y-2.5">
                  <p className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                    <span>Add Event to Calendar</span>
                    <span className="font-mono text-[10px] text-slate-400">
                      {flagship.durationMinutes} min · Online Live
                    </span>
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="h-9 border-slate-700 bg-slate-800/70 text-slate-100 hover:bg-slate-800 hover:text-white justify-center"
                    >
                      <a
                        href={buildGoogleCalendarUrl(flagship)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <CalendarPlus className="h-3.5 w-3.5 mr-1.5 text-amber-400" />
                        <span>Google Calendar</span>
                      </a>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        triggerIcsDownload(flagship);
                        toast.success('Downloaded calendar invite (.ics).');
                      }}
                      className="h-9 border-slate-700 bg-slate-800/70 text-slate-100 hover:bg-slate-800 hover:text-white justify-center cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5 mr-1.5 text-blue-400" />
                      <span>Download .ics</span>
                    </Button>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#070E1C] p-3.5 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                    <span>Includes Practical PCB &amp; SPICE Files + E-Certificate</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Attendees receive full KiCad / Virtual Lab schematic templates and eligibility for an{' '}
                    <Link href="/learn#credential-verification" className="text-blue-400 hover:underline">
                      EI HOUSE Verifiable Credential
                    </Link>
                    .
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. MULTI-TRACK SYMPOSIUM EXPLORER */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-7">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="space-y-1.5">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-blue-700">
              Engineering Symposium Tracks
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B1528] tracking-tight">
              Webinars, Structured Cohorts &amp; R&amp;D Colloquiums
            </h2>
            <p className="text-sm text-slate-600 max-w-2xl">
              Filter live engineering workshops, multi-week embedded/PCB cohorts, and institutional research colloquiums.
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topic, STM32, GaN, PCB, speaker..."
              aria-label="Search symposium sessions"
              className="pl-9 pr-8 h-10 bg-white border-slate-300"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Track Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: 'All Sessions', count: trackCounts.all, icon: Sparkles },
              { id: 'live-webinar', label: 'Live Webinars', count: trackCounts['live-webinar'], icon: Radio },
              { id: 'course-bootcamp', label: 'Cohort Courses & Bootcamps', count: trackCounts['course-bootcamp'], icon: GraduationCap },
              { id: 'innovation-research', label: 'Innovation & R&D Colloquiums', count: trackCounts['innovation-research'], icon: Microscope },
              { id: 'scheduled-roadmap', label: 'Upcoming Schedule', count: trackCounts['scheduled-roadmap'], icon: Calendar },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTrack === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTrack(tab.id)}
                className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold border transition-all cursor-pointer ${
                  active
                    ? 'bg-[#0B1528] text-white border-[#0B1528] shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? 'text-amber-400' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-mono font-bold tabular-nums ${
                    active ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Domain & Difficulty Filter Chips */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1">
            <Filter className="h-3.5 w-3.5" />
            Filter:
          </span>

          <button
            type="button"
            onClick={() => setSelectedDomain('ALL')}
            className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
              selectedDomain === 'ALL'
                ? 'bg-blue-50 text-blue-800 border border-blue-200 font-semibold'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            All Domains
          </button>
          {WEBINAR_DOMAINS.map((domain) => (
            <button
              key={domain}
              type="button"
              onClick={() => setSelectedDomain(selectedDomain === domain ? 'ALL' : domain)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                selectedDomain === domain
                  ? 'bg-blue-50 text-blue-800 border border-blue-200 font-semibold'
                  : 'text-slate-600 hover:bg-slate-100 border border-transparent'
              }`}
            >
              {domain}
            </button>
          ))}

          <span className="hidden sm:inline-block h-4 w-px bg-slate-200 mx-1" />

          <button
            type="button"
            onClick={() => setSelectedLevel('ALL')}
            className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
              selectedLevel === 'ALL'
                ? 'bg-amber-50 text-amber-800 border border-amber-200 font-semibold'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Any Level
          </button>
          {WEBINAR_LEVELS.map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => setSelectedLevel(selectedLevel === level ? 'ALL' : level)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                selectedLevel === level
                  ? 'bg-amber-50 text-amber-800 border border-amber-200 font-semibold'
                  : 'text-slate-600 hover:bg-slate-100 border border-transparent'
              }`}
            >
              {level}
            </button>
          ))}
        </div>

        {/* Sessions Grid */}
        {filteredEvents.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-3">
            <FlaskConical className="h-8 w-8 text-slate-400 mx-auto" />
            <h3 className="font-display text-lg font-bold text-[#0B1528]">
              No matching symposium sessions
            </h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Try clearing your domain, difficulty, or search filter to explore all live webinars, cohorts, and research sessions.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setActiveTrack('all');
                setSelectedDomain('ALL');
                setSelectedLevel('ALL');
                setSearchQuery('');
              }}
            >
              Reset All Filters
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {filteredEvents.map((ev) => {
              const meta = WEBINAR_TRACK_META[ev.track];
              const seatPct = Math.min(
                100,
                Math.round((ev.seatsRegistered / Math.max(1, ev.seatsTotal)) * 100)
              );
              const extUrl = sanitizeEventUrl(ev.externalRegistrationUrl);
              return (
                <article
                  key={ev.id}
                  id={ev.slug}
                  className="group relative flex flex-col h-full rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:shadow-lg hover:border-slate-300 transition-all overflow-hidden"
                >
                  <div className={`h-1 w-full bg-gradient-to-r ${meta.accentClass}`} />

                  <div className="p-6 space-y-4 flex-1 flex flex-col">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${meta.badgeClass}`}
                      >
                        {meta.shortLabel}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {ev.featured && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#0B1528] text-amber-300">
                            Featured
                          </span>
                        )}
                        <span className="text-[11px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                          {ev.level}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                        {ev.domain}
                      </p>
                      <h3 className="font-display text-lg font-bold text-[#0B1528] leading-snug group-hover:text-blue-800 transition-colors">
                        {ev.title}
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                        {ev.subtitle}
                      </p>
                    </div>

                    <div className="mt-auto rounded-xl border border-slate-100 bg-slate-50/80 p-3 space-y-1.5 text-xs">
                      <div className="flex items-center gap-2 text-slate-700 font-medium">
                        <Calendar className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                        <span className="truncate">{formatSymposiumIstDate(ev.startDateISO)}</span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-600">
                        <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span>
                          {ev.durationMinutes} mins · {ev.speakerName}
                        </span>
                      </div>
                    </div>

                    {/* Seat Telemetry */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500 font-medium flex items-center gap-1">
                          <Users className="h-3 w-3 text-slate-400" />
                          <span>
                            {ev.seatsRegistered} / {ev.seatsTotal} seats reserved
                          </span>
                        </span>
                        {ev.certificateEligible && (
                          <span className="text-emerald-700 font-semibold flex items-center gap-1">
                            <Award className="h-3 w-3" />
                            <span>Certificate</span>
                          </span>
                        )}
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#0B1528] transition-all"
                          style={{ width: `${seatPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-auto px-6 py-4 border-t border-slate-100 bg-slate-50/60 flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenRegistration(ev)}
                      className="flex-1 h-9 text-xs font-semibold bg-white cursor-pointer"
                    >
                      View Syllabus &amp; Agenda
                    </Button>
                    {ev.registrationMode === 'external' && extUrl ? (
                      <Button
                        asChild
                        size="sm"
                        className="h-9 text-xs font-bold bg-[#172D4D] hover:bg-[#0B1528] text-white"
                      >
                        <a href={extUrl} target="_blank" rel="noopener noreferrer">
                          <span>Register</span>
                          <ExternalLink className="h-3 w-3 ml-1" />
                        </a>
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleOpenRegistration(ev)}
                        className="h-9 text-xs font-bold bg-[#172D4D] hover:bg-[#0B1528] text-white cursor-pointer"
                      >
                        Register
                      </Button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. SPEAKER / RESEARCH COLLABORATION CALLOUT BANNER */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-[#0B1528] via-[#132342] to-[#0B1528] p-8 sm:p-10 text-white shadow-xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/15 border border-blue-400/30 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-blue-300">
                <Microscope className="h-3.5 w-3.5" />
                Academic &amp; Industry R&amp;D Collaboration
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                Propose a Research Colloquium or Technical Workshop
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                Are you a university professor, principal hardware architect, or semiconductor R&amp;D engineer? Host a co-branded workshop on Embedded Systems, Power Electronics, or Virtual Lab Digital Twins with EI HOUSE.
              </p>
            </div>
            <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
              <Button
                type="button"
                size="lg"
                onClick={() => setProposalOpen(true)}
                className="h-11 bg-[#F59E0B] hover:bg-[#D97706] text-[#0B1528] font-bold cursor-pointer"
              >
                <Send className="h-4 w-4 mr-2" />
                <span>Submit Speaker Proposal</span>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="h-11 border-slate-700 bg-slate-900/60 text-white hover:bg-slate-800"
              >
                <Link href="/contact?subject=Research%20Colloquium%20or%20Technical%20Workshop%20Proposal">
                  <span>Contact Symposium Desk</span>
                  <ArrowRight className="h-4 w-4 ml-1.5" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. SYLLABUS, AGENDA & NATIVE REGISTRATION MODAL */}
      <Dialog
        open={Boolean(activeSession)}
        onOpenChange={(open) => {
          if (!open) setActiveSession(null);
        }}
      >
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto p-0 gap-0">
          {activeSession && (
            <>
              <div className="bg-[#0B1528] text-white p-6 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-amber-500/20 border border-amber-400/40 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                    {WEBINAR_TRACK_META[activeSession.track].label}
                  </span>
                  <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] font-mono text-slate-300">
                    {activeSession.domain} · {activeSession.level}
                  </span>
                </div>
                <DialogHeader>
                  <DialogTitle className="font-display text-xl sm:text-2xl font-bold text-white text-left">
                    {activeSession.title}
                  </DialogTitle>
                  <DialogDescription className="text-slate-300 text-xs sm:text-sm text-left">
                    {formatSymposiumIstDate(activeSession.startDateISO)} · {activeSession.durationMinutes} minutes · Speaker: {activeSession.speakerName} ({activeSession.speakerOrg})
                  </DialogDescription>
                </DialogHeader>
              </div>

              <div className="p-6 space-y-6 bg-white">
                <p className="text-sm text-slate-700 leading-relaxed">
                  {activeSession.description}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Minute-by-Minute Agenda */}
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Technical Agenda
                    </h4>
                    <div className="space-y-2">
                      {activeSession.agenda.map((item, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-0.5"
                        >
                          <p className="font-mono text-[11px] font-bold text-blue-700">
                            {item.time}
                          </p>
                          <p className="text-slate-800 font-medium">{item.topic}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Takeaways & Verifiable Credential Preview */}
                  <div className="space-y-4">
                    <div className="space-y-2.5">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Key Engineering Takeaways
                      </h4>
                      <ul className="space-y-2">
                        {activeSession.outcomes.map((outcome, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{outcome}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {activeSession.certificateEligible && (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-1.5">
                        <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                          <Award className="h-4 w-4 text-emerald-600" />
                          <span>EI HOUSE Verifiable Credential Preview</span>
                        </div>
                        <p className="text-[11px] text-emerald-800 leading-relaxed">
                          Verified participants receive a SHA-256 signed digital certificate with QR verification at{' '}
                          <span className="font-mono">eihouseindia.in/learn</span>.
                        </p>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2">
                      <Button asChild variant="outline" size="sm" className="text-xs">
                        <a
                          href={buildGoogleCalendarUrl(activeSession)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <CalendarPlus className="h-3.5 w-3.5 mr-1.5 text-amber-600" />
                          Google Calendar
                        </a>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          triggerIcsDownload(activeSession);
                          toast.success('Calendar invite (.ics) downloaded.');
                        }}
                        className="text-xs cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5 mr-1.5 text-blue-600" />
                        Download .ics
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Registration Panel */}
                <div className="border-t border-slate-200 pt-5">
                  {activeSession.registrationMode === 'external' &&
                  sanitizeEventUrl(activeSession.externalRegistrationUrl) ? (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-[#0B1528]">
                          External Registration Portal Active
                        </p>
                        <p className="text-xs text-slate-600">
                          Complete your registration directly via our verified form portal.
                        </p>
                      </div>
                      <Button
                        asChild
                        className="bg-[#F59E0B] hover:bg-[#D97706] text-[#0B1528] font-bold shrink-0"
                      >
                        <a
                          href={sanitizeEventUrl(activeSession.externalRegistrationUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <span>Register Now</span>
                          <ExternalLink className="h-4 w-4 ml-1.5" />
                        </a>
                      </Button>
                    </div>
                  ) : confirmedSessionId === activeSession.id ? (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 space-y-3">
                      <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                        <span>Registration Confirmed for {activeSession.title}</span>
                      </div>
                      <p className="text-xs text-emerald-800">
                        Your seat is reserved ({activeSession.seatsRegistered} / {activeSession.seatsTotal}). Save the session to your calendar right now:
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => triggerIcsDownload(activeSession)}
                          className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5 mr-1.5" />
                          Download .ics Invite
                        </Button>
                        <Button asChild variant="outline" size="sm" className="text-xs bg-white">
                          <a
                            href={buildGoogleCalendarUrl(activeSession)}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <CalendarPlus className="h-3.5 w-3.5 mr-1.5" />
                            Add to Google Calendar
                          </a>
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitNativeRegistration} className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-bold text-[#0B1528]">
                          Instant Free Seat Reservation
                        </h4>
                        <span className="text-xs font-mono text-slate-500">
                          {activeSession.seatsTotal - activeSession.seatsRegistered} seats left
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label htmlFor="symp-reg-name">Full Name *</Label>
                          <Input
                            id="symp-reg-name"
                            required
                            value={regName}
                            onChange={(e) => setRegName(e.target.value)}
                            placeholder="Dr. / Er. Full Name"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="symp-reg-email">Email Address *</Label>
                          <Input
                            id="symp-reg-email"
                            type="email"
                            required
                            value={regEmail}
                            onChange={(e) => setRegEmail(e.target.value)}
                            placeholder="engineer@institution.edu"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="symp-reg-org">College / Company / Lab *</Label>
                          <Input
                            id="symp-reg-org"
                            required
                            value={regOrg}
                            onChange={(e) => setRegOrg(e.target.value)}
                            placeholder="IIT Delhi / Hardware R&D Team"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="symp-reg-role">Role / Semester (Optional)</Label>
                          <Input
                            id="symp-reg-role"
                            value={regRole}
                            onChange={(e) => setRegRole(e.target.value)}
                            placeholder="B.Tech ECE / PCB Engineer / Faculty"
                          />
                        </div>
                      </div>
                      <Button
                        type="submit"
                        disabled={submittingReg}
                        className="w-full sm:w-auto h-10 bg-[#0B1528] hover:bg-[#172D4D] text-white font-bold cursor-pointer"
                      >
                        {submittingReg ? 'Reserving Seat...' : 'Confirm Free Registration'}
                      </Button>
                    </form>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* 5. SPEAKER / COLLOQUIUM PROPOSAL MODAL */}
      <Dialog open={proposalOpen} onOpenChange={setProposalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-xl text-[#0B1528]">
              Propose a Research Colloquium or Workshop
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600">
              Share your proposed engineering topic, research domain, and institution.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitProposal} className="space-y-3.5 pt-2">
            <div className="space-y-1">
              <Label htmlFor="prop-name">Speaker / Coordinator Name *</Label>
              <Input
                id="prop-name"
                required
                value={propName}
                onChange={(e) => setPropName(e.target.value)}
                placeholder="Dr. Vikram Malhotra"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="prop-email">Institutional or Work Email *</Label>
              <Input
                id="prop-email"
                type="email"
                required
                value={propEmail}
                onChange={(e) => setPropEmail(e.target.value)}
                placeholder="faculty@ee.iitd.ac.in"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="prop-org">University / Lab / Organization *</Label>
              <Input
                id="prop-org"
                required
                value={propOrg}
                onChange={(e) => setPropOrg(e.target.value)}
                placeholder="Department of Electrical Engineering, IIT Delhi"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="prop-topic">Abstract / Proposed Topic *</Label>
              <Textarea
                id="prop-topic"
                required
                rows={4}
                value={propTopic}
                onChange={(e) => setPropTopic(e.target.value)}
                placeholder="Outline the session focus (e.g. STM32 motor control, power electronics lab, or simulation module) and preferred format."
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setProposalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submittingProposal}
                className="bg-[#0B1528] hover:bg-[#172D4D] text-white font-semibold"
              >
                {submittingProposal ? 'Submitting...' : 'Submit Proposal'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

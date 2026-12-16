'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  Download,
  Edit3,
  ExternalLink,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  Users,
  Video,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { getAuthenticatedJsonHeaders } from '@/lib/client-auth';
import {
  DEFAULT_SYMPOSIUM_EVENTS,
  WEBINAR_DOMAINS,
  WEBINAR_LEVELS,
  WEBINAR_TRACK_META,
  escapeCsvCell,
  formatSymposiumIstDate,
} from '@/modules/webinar/symposium-catalog';
import type {
  WebinarEvent,
  WebinarLevel,
  WebinarRegistrationMode,
  WebinarRegistrationRecord,
  WebinarStatus,
  WebinarTrack,
} from '@/types';

interface EditorDraft {
  id?: string;
  isNew: boolean;
  title: string;
  subtitle: string;
  description: string;
  track: WebinarTrack;
  domain: string;
  level: WebinarLevel;
  status: WebinarStatus;
  featured: boolean;
  startDateISO: string;
  durationMinutes: number;
  speakerName: string;
  speakerRole: string;
  speakerOrg: string;
  agendaText: string;
  outcomesText: string;
  certificateEligible: boolean;
  registrationMode: WebinarRegistrationMode;
  externalRegistrationUrl: string;
  seatsTotal: number;
}

function eventToDraft(ev?: WebinarEvent): EditorDraft {
  if (!ev) {
    return {
      isNew: true,
      title: '',
      subtitle: '',
      description: '',
      track: 'live-webinar',
      domain: 'PCB & DFM',
      level: 'All Levels',
      status: 'upcoming',
      featured: false,
      startDateISO: '2026-12-20T17:00:00+05:30',
      durationMinutes: 90,
      speakerName: 'Er. Monu Prajapati',
      speakerRole: 'Founder & Chief Systems Architect',
      speakerOrg: 'Engineering Innovation House (EI HOUSE)',
      agendaText: '05:00 PM – 05:30 PM IST | Architecture & Circuit Walkthrough\n05:30 PM – 06:15 PM IST | Live Hardware / Virtual Lab Demo',
      outcomesText: 'Build production-grade hardware workflows.\nVerify design constraints cleanly.',
      certificateEligible: true,
      registrationMode: 'native',
      externalRegistrationUrl: '',
      seatsTotal: 250,
    };
  }
  return {
    id: ev.id,
    isNew: false,
    title: ev.title,
    subtitle: ev.subtitle,
    description: ev.description,
    track: ev.track,
    domain: ev.domain,
    level: ev.level,
    status: ev.status,
    featured: ev.featured,
    startDateISO: ev.startDateISO,
    durationMinutes: ev.durationMinutes,
    speakerName: ev.speakerName,
    speakerRole: ev.speakerRole,
    speakerOrg: ev.speakerOrg,
    agendaText: ev.agenda.map((a) => `${a.time} | ${a.topic}`).join('\n'),
    outcomesText: ev.outcomes.join('\n'),
    certificateEligible: ev.certificateEligible,
    registrationMode: ev.registrationMode,
    externalRegistrationUrl: ev.externalRegistrationUrl || '',
    seatsTotal: ev.seatsTotal,
  };
}

export function AdminWebinarsManager({
  onOpenSettingsTab,
}: {
  onOpenSettingsTab?: () => void;
}) {
  const [events, setEvents] = useState<WebinarEvent[]>(DEFAULT_SYMPOSIUM_EVENTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editor, setEditor] = useState<EditorDraft | null>(null);

  const [registrationsModalEvent, setRegistrationsModalEvent] = useState<WebinarEvent | null>(null);
  const [registrations, setRegistrations] = useState<WebinarRegistrationRecord[]>([]);
  const [loadingRegs, setLoadingRegs] = useState(false);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/webinars', { cache: 'no-store' });
      const data = await res.json().catch(() => null);
      if (res.ok && Array.isArray(data?.events)) {
        setEvents(data.events);
      }
    } catch {
      // Keep curated fallback list
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const handleSaveEditor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editor) return;
    setSaving(true);
    try {
      const headers = await getAuthenticatedJsonHeaders();
      const agenda = editor.agendaText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [timePart, ...topicParts] = line.split('|');
          if (topicParts.length === 0) {
            return { time: 'Session Block', topic: timePart.trim() };
          }
          return { time: timePart.trim(), topic: topicParts.join('|').trim() };
        })
        .filter((a) => a.topic.length > 0);

      const outcomes = editor.outcomesText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

      const res = await fetch('/api/webinars', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action: 'upsert',
          id: editor.id,
          title: editor.title.trim(),
          subtitle: editor.subtitle.trim(),
          description: editor.description.trim(),
          track: editor.track,
          domain: editor.domain.trim(),
          level: editor.level,
          status: editor.status,
          featured: editor.featured,
          startDateISO: editor.startDateISO.trim(),
          durationMinutes: Number(editor.durationMinutes) || 90,
          speakerName: editor.speakerName.trim(),
          speakerRole: editor.speakerRole.trim(),
          speakerOrg: editor.speakerOrg.trim(),
          agenda,
          outcomes,
          certificateEligible: editor.certificateEligible,
          registrationMode: editor.registrationMode,
          externalRegistrationUrl: editor.externalRegistrationUrl.trim(),
          seatsTotal: Number(editor.seatsTotal) || 250,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || 'Failed to save webinar event.');
        return;
      }
      toast.success(editor.isNew ? 'Webinar session created.' : 'Webinar session updated.');
      setEditor(null);
      await loadEvents();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save webinar.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFeatured = async (ev: WebinarEvent) => {
    try {
      const headers = await getAuthenticatedJsonHeaders();
      const res = await fetch('/api/webinars', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action: 'toggleFeatured',
          id: ev.id,
          featured: !ev.featured,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || 'Failed to toggle featured state.');
        return;
      }
      toast.success(!ev.featured ? 'Promoted to Flagship Hero.' : 'Removed from Flagship Hero.');
      await loadEvents();
    } catch {
      toast.error('Failed to toggle featured webinar.');
    }
  };

  const handleDeleteEvent = async (ev: WebinarEvent) => {
    try {
      const headers = await getAuthenticatedJsonHeaders();
      const res = await fetch('/api/webinars', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action: 'delete',
          id: ev.id,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || 'Failed to delete webinar.');
        return;
      }
      toast.success('Deleted Firestore override/session.');
      await loadEvents();
    } catch {
      toast.error('Failed to delete webinar.');
    }
  };

  const handleOpenRegistrations = async (ev: WebinarEvent) => {
    setRegistrationsModalEvent(ev);
    setRegistrations([]);
    setLoadingRegs(true);
    try {
      const headers = await getAuthenticatedJsonHeaders();
      const res = await fetch(
        `/api/webinars?view=registrations&webinarId=${encodeURIComponent(ev.id)}`,
        { headers, cache: 'no-store' }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || 'Could not load attendees.');
        return;
      }
      setRegistrations(Array.isArray(data.registrations) ? data.registrations : []);
    } catch {
      toast.error('Failed to load registered attendees.');
    } finally {
      setLoadingRegs(false);
    }
  };

  const handleExportCsv = () => {
    if (!registrationsModalEvent || registrations.length === 0) return;
    const headers = ['Registration ID', 'Webinar', 'Name', 'Email', 'Organization', 'Role', 'Registered At'];
    const rows = registrations.map((r) =>
      [
        r.id,
        r.webinarTitle || registrationsModalEvent.title,
        r.name,
        r.email,
        r.organization,
        r.role || '',
        r.createdAt,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
    const csv = [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${registrationsModalEvent.slug || registrationsModalEvent.id}-attendees.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`Exported ${registrations.length} attendee rows to CSV.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#0B1528] flex items-center gap-2">
            <Video className="h-6 w-6 text-amber-600" />
            <span>Webinars, Cohorts &amp; Symposium Manager ({events.length})</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Create, edit, feature, schedule, and export CSV attendee rosters across Live Webinars, Cohorts, and R&amp;D Colloquiums.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadEvents()}
            disabled={loading}
          >
            <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          {onOpenSettingsTab && (
            <Button type="button" variant="outline" size="sm" onClick={onOpenSettingsTab}>
              Legacy Banner Form
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            onClick={() => setEditor(eventToDraft())}
            className="bg-[#0B1528] hover:bg-[#172D4D] text-white"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            New Symposium Session
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full md:table-fixed text-left text-xs sm:text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider font-semibold text-slate-500">
            <tr>
              <th className="px-4 py-3 md:w-[34%]">Session Title &amp; Speaker</th>
              <th className="px-3 py-3 md:w-[16%]">Track &amp; Domain</th>
              <th className="px-3 py-3 md:w-[18%]">Schedule (IST)</th>
              <th className="px-3 py-3 md:w-[12%]">Status &amp; Seats</th>
              <th className="px-4 py-3 text-right md:w-[20%]">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {events.map((ev) => {
              const trackMeta = WEBINAR_TRACK_META[ev.track];
              return (
                <tr key={ev.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 min-w-0">
                    <p className="font-semibold text-[#0B1528] truncate" title={ev.title}>
                      {ev.title}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {ev.speakerName} · {ev.speakerOrg}
                    </p>
                  </td>
                  <td className="px-3 py-3 min-w-0">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${trackMeta.badgeClass}`}
                    >
                      {trackMeta.shortLabel}
                    </span>
                    <p className="text-[11px] text-slate-600 mt-1 truncate">
                      {ev.domain} · {ev.level}
                    </p>
                  </td>
                  <td className="px-3 py-3 text-xs text-slate-700">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                      <span className="truncate">{formatSymposiumIstDate(ev.startDateISO)}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                      {ev.durationMinutes} min · {ev.registrationMode}
                    </p>
                  </td>
                  <td className="px-3 py-3">
                    <span className="inline-block rounded bg-slate-100 px-2 py-0.5 text-[10px] font-mono font-bold uppercase text-slate-700">
                      {ev.status}
                    </span>
                    <p className="text-[11px] font-mono text-slate-500 mt-1 tabular-nums">
                      {ev.seatsRegistered} / {ev.seatsTotal}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex flex-wrap items-center justify-end gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant={ev.featured ? 'primary' : 'outline'}
                        onClick={() => void handleToggleFeatured(ev)}
                        title={ev.featured ? 'Featured Hero' : 'Set as Flagship Hero'}
                        className="h-7 px-2 text-[11px]"
                      >
                        <Star className={`h-3 w-3 ${ev.featured ? 'fill-amber-300 text-amber-300' : ''}`} />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => void handleOpenRegistrations(ev)}
                        title="View & Export Registered Attendees"
                        className="h-7 px-2 text-[11px]"
                      >
                        <Users className="h-3 w-3 mr-1" />
                        <span>Roster</span>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setEditor(eventToDraft(ev))}
                        title="Edit Session"
                        className="h-7 px-2 text-[11px]"
                      >
                        <Edit3 className="h-3 w-3" />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => void handleDeleteEvent(ev)}
                        title="Delete Session"
                        className="h-7 px-2 text-[11px] text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Symposium Modal */}
      <Dialog open={Boolean(editor)} onOpenChange={(o) => !o && setEditor(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-xl text-[#0B1528]">
              {editor?.isNew ? 'Create Symposium Session' : 'Edit Symposium Session'}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Updates publish to /webinar immediately via Firestore &amp; Next.js ISR revalidation.
            </DialogDescription>
          </DialogHeader>
          {editor && (
            <form onSubmit={handleSaveEditor} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="adm-web-title">Session Title *</Label>
                <Input
                  id="adm-web-title"
                  required
                  value={editor.title}
                  onChange={(e) => setEditor({ ...editor, title: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="adm-web-sub">Subtitle</Label>
                <Input
                  id="adm-web-sub"
                  value={editor.subtitle}
                  onChange={(e) => setEditor({ ...editor, subtitle: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="adm-web-track">Track</Label>
                  <select
                    id="adm-web-track"
                    value={editor.track}
                    onChange={(e) => setEditor({ ...editor, track: e.target.value as WebinarTrack })}
                    className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs"
                  >
                    <option value="live-webinar">Live Webinar</option>
                    <option value="course-bootcamp">Course / Bootcamp</option>
                    <option value="innovation-research">Innovation &amp; R&amp;D</option>
                    <option value="scheduled-roadmap">Scheduled</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="adm-web-domain">Domain</Label>
                  <select
                    id="adm-web-domain"
                    value={editor.domain}
                    onChange={(e) => setEditor({ ...editor, domain: e.target.value })}
                    className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs"
                  >
                    {WEBINAR_DOMAINS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="adm-web-level">Level</Label>
                  <select
                    id="adm-web-level"
                    value={editor.level}
                    onChange={(e) => setEditor({ ...editor, level: e.target.value as WebinarLevel })}
                    className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs"
                  >
                    {WEBINAR_LEVELS.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="adm-web-iso">Start Date &amp; Time (ISO)</Label>
                  <Input
                    id="adm-web-iso"
                    value={editor.startDateISO}
                    onChange={(e) => setEditor({ ...editor, startDateISO: e.target.value })}
                    placeholder="2026-12-20T17:00:00+05:30"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="adm-web-status">Status</Label>
                  <select
                    id="adm-web-status"
                    value={editor.status}
                    onChange={(e) => setEditor({ ...editor, status: e.target.value as WebinarStatus })}
                    className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs"
                  >
                    <option value="upcoming">upcoming</option>
                    <option value="live">live</option>
                    <option value="scheduled">scheduled</option>
                    <option value="completed">completed</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="adm-web-seats">Total Seats</Label>
                  <Input
                    id="adm-web-seats"
                    type="number"
                    min={10}
                    max={10000}
                    value={editor.seatsTotal}
                    onChange={(e) => setEditor({ ...editor, seatsTotal: Number(e.target.value) || 250 })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="adm-web-spk">Speaker Name</Label>
                  <Input
                    id="adm-web-spk"
                    value={editor.speakerName}
                    onChange={(e) => setEditor({ ...editor, speakerName: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="adm-web-role">Speaker Role</Label>
                  <Input
                    id="adm-web-role"
                    value={editor.speakerRole}
                    onChange={(e) => setEditor({ ...editor, speakerRole: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="adm-web-org">Organization</Label>
                  <Input
                    id="adm-web-org"
                    value={editor.speakerOrg}
                    onChange={(e) => setEditor({ ...editor, speakerOrg: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="adm-web-desc">Description</Label>
                <Textarea
                  id="adm-web-desc"
                  rows={3}
                  value={editor.description}
                  onChange={(e) => setEditor({ ...editor, description: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="adm-web-agenda">Agenda (1 line per item: Time | Topic)</Label>
                  <Textarea
                    id="adm-web-agenda"
                    rows={4}
                    value={editor.agendaText}
                    onChange={(e) => setEditor({ ...editor, agendaText: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="adm-web-outcomes">Key Outcomes (1 per line)</Label>
                  <Textarea
                    id="adm-web-outcomes"
                    rows={4}
                    value={editor.outcomesText}
                    onChange={(e) => setEditor({ ...editor, outcomesText: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                <div className="space-y-1.5">
                  <Label htmlFor="adm-web-regmode">Registration Mode</Label>
                  <select
                    id="adm-web-regmode"
                    value={editor.registrationMode}
                    onChange={(e) =>
                      setEditor({ ...editor, registrationMode: e.target.value as WebinarRegistrationMode })
                    }
                    className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs"
                  >
                    <option value="native">Native In-App Registration</option>
                    <option value="external">External HTTPS Link</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="adm-web-exturl">External Registration URL (Optional)</Label>
                  <Input
                    id="adm-web-exturl"
                    type="url"
                    value={editor.externalRegistrationUrl}
                    onChange={(e) => setEditor({ ...editor, externalRegistrationUrl: e.target.value })}
                    placeholder="https://docs.google.com/forms/..."
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <Switch
                    checked={editor.featured}
                    onCheckedChange={(v) => setEditor({ ...editor, featured: v })}
                  />
                  <span>Featured Flagship Hero</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <Switch
                    checked={editor.certificateEligible}
                    onCheckedChange={(v) => setEditor({ ...editor, certificateEligible: v })}
                  />
                  <span>Certificate Eligible</span>
                </label>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditor(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving} className="bg-[#0B1528] text-white">
                  {saving ? 'Saving...' : 'Save Session'}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Registered Attendees Roster Modal + CSV Export */}
      <Dialog
        open={Boolean(registrationsModalEvent)}
        onOpenChange={(o) => !o && setRegistrationsModalEvent(null)}
      >
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-lg text-[#0B1528]">
              Registered Attendees — {registrationsModalEvent?.title}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              View live Firestore native registrations and export CSV for certificate issuance.
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center justify-between gap-2 py-2">
            <span className="text-xs font-mono text-slate-600">
              {loadingRegs ? 'Loading roster...' : `${registrations.length} registrations found`}
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={registrations.length === 0}
                onClick={handleExportCsv}
              >
                <Download className="h-3.5 w-3.5 mr-1.5" />
                Export CSV
              </Button>
              <Button asChild size="sm" variant="outline">
                <a href="/webinar" target="_blank" rel="noopener noreferrer">
                  <span>View /webinar</span>
                  <ExternalLink className="h-3.5 w-3.5 ml-1" />
                </a>
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px]">
                <tr>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2">Email</th>
                  <th className="px-3 py-2">Organization</th>
                  <th className="px-3 py-2">Registered At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {registrations.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-3 py-6 text-center text-slate-500">
                      {loadingRegs ? 'Fetching records...' : 'No native registrations recorded yet for this session.'}
                    </td>
                  </tr>
                ) : (
                  registrations.map((reg) => (
                    <tr key={reg.id}>
                      <td className="px-3 py-2 font-medium text-slate-900">{reg.name}</td>
                      <td className="px-3 py-2 font-mono text-slate-700">{reg.email}</td>
                      <td className="px-3 py-2 text-slate-600">{reg.organization}</td>
                      <td className="px-3 py-2 font-mono text-[11px] text-slate-500">
                        {reg.createdAt ? new Date(reg.createdAt).toLocaleString('en-IN') : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import {
  Lock,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  LogIn,
  UserPlus,
  Send,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { captureReturnUrl, useAuth } from '@/modules/auth/auth-context';
import { buildAuthHref } from '@/lib/redirect';
import { getAuthenticatedJsonHeaders } from '@/lib/client-auth';
import { cn } from '@/lib/utils';

const QUICK_SUBJECT_PRESETS = [
  'Institutional & Academic Partnership',
  'STEM Education & 45-Day Training',
  'Engineering R&D & PCB Prototyping',
  'Components & Datasheet Inquiry',
  'Editorial & Technical Publishing',
  'General Executive Communication',
] as const;

export function ContactForm() {
  const { firebaseUser, profile, loading: authLoading } = useAuth();
  const searchParams = useSearchParams();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [returnUrl, setReturnUrl] = useState('/contact');

  useEffect(() => {
    const subParam = searchParams.get('subject');
    if (subParam) {
      setSubject(subParam);
      setSent(false);
    }
    if (typeof window !== 'undefined') {
      setReturnUrl(`${window.location.pathname}${window.location.search}`);
    }
  }, [searchParams]);

  useEffect(() => {
    if (firebaseUser) {
      setName(profile?.displayName || firebaseUser.displayName || '');
      setEmail(profile?.email || firebaseUser.email || '');
    }
  }, [firebaseUser, profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      toast.error('Please sign in to submit an inquiry.');
      return;
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();

    if (cleanName.length < 2 || cleanName.length > 100) {
      toast.error('Name is required (2–100 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 160) {
      toast.error('Please enter a valid email address.');
      return;
    }
    if (cleanSubject.length < 4 || cleanSubject.length > 150) {
      toast.error('Subject is required (4–150 characters).');
      return;
    }
    if (cleanMessage.length < 20 || cleanMessage.length > 3000) {
      toast.error('Message must be between 20 and 3000 characters.');
      return;
    }

    setSending(true);
    try {
      const authHeaders = await getAuthenticatedJsonHeaders();
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          subject: cleanSubject,
          message: cleanMessage,
        }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        throw new Error(data?.error || 'Unable to send message.');
      }

      setSent(true);
      setMessage('');
      toast.success('Message delivered to the executive & editorial desk.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs shrink-0">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-[#0B1528]">
              Inquiry Delivered
            </h3>
            <p className="text-xs text-emerald-700 font-mono font-semibold">
              Official Target Inbox: info@eihouseindia.in
            </p>
          </div>
        </div>
        <p className="text-sm text-slate-700 leading-relaxed">
          Thank you, <strong>{name || 'Engineer'}</strong>. Your inquiry has been routed to{' '}
          <strong>info@eihouseindia.in</strong>. Typical response from our central engineering and technical team
          will be delivered to <strong>{email}</strong> within 24 business hours.
        </p>
        <Button type="button" variant="outline" size="sm" onClick={() => setSent(false)} className="bg-white">
          Send Another Inquiry
        </Button>
      </div>
    );
  }

  if (authLoading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-[#FAFBFD] p-6 sm:p-8 space-y-5">
        <Skeleton className="h-6 w-48" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-10 w-36" />
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#05080F] text-white p-6 sm:p-7 space-y-5 shadow-sm">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#1D4ED8]/60 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(29,78,216,0.18)_0%,transparent_70%)] blur-2xl"
        />

        <div className="relative z-10 flex items-start gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0B1528] border border-white/15 text-[#F59E0B] shrink-0">
            <Lock className="h-5 w-5" />
          </div>
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
              <ShieldCheck className="h-3.5 w-3.5 text-[#F59E0B]" />
              <span>Verified Inquiry &amp; Technical Desk</span>
            </div>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-white">
              Sign In to Submit an Inquiry
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              To protect our engineering desks from spam, maintain calibrated response targets, and securely link
              project schematics, course syllabi, and lab partnership proposals, please sign in with your verified EI
              House account.
            </p>
          </div>
        </div>

        <div className="relative z-10 rounded-xl bg-white/[0.04] border border-white/10 p-4 space-y-2 text-xs text-slate-300">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#F59E0B]">
            Official Inquiry Destination &amp; Response Target
          </p>
          <ul className="space-y-1.5">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                Dispatched directly to our official inbox:{' '}
                <strong className="font-mono text-white">info@eihouseindia.in</strong>.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
              <span>Typical Response: Within 24 business hours (subject to inquiry complexity &amp; volume).</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
              <span>Custom quotes, datasheets, and reports securely linked to your account.</span>
            </li>
          </ul>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-3 pt-1">
          <Link
            href={buildAuthHref('/auth/login', returnUrl)}
            onClick={() => captureReturnUrl(returnUrl)}
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#F59E0B] px-5 py-2.5 text-sm font-semibold text-[#05080F] hover:bg-amber-400 transition-colors ei-btn-glow"
          >
            <LogIn className="h-4 w-4 shrink-0" />
            <span>Sign In to Submit an Inquiry</span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </Link>
          <Link
            href={buildAuthHref('/auth/register', returnUrl)}
            onClick={() => captureReturnUrl(returnUrl)}
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg border border-white/25 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
          >
            <UserPlus className="h-4 w-4 text-slate-300 shrink-0" />
            <span>Create Free Account</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-slate-200 bg-[#FAFBFD] p-5 sm:p-6 space-y-5"
    >
      {/* Verified Session Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-xs">
        <div className="inline-flex items-center gap-1.5 font-semibold text-emerald-900">
          <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>Verified Session Active</span>
        </div>
        <span className="font-mono text-[11px] text-emerald-800 truncate">{email}</span>
      </div>

      {/* Quick Topic Presets */}
      <div className="space-y-2">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          <Sparkles className="h-3 w-3 text-[#F59E0B]" />
          <span>Quick Topic Presets</span>
        </p>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_SUBJECT_PRESETS.map((preset) => {
            const active = subject.trim().toLowerCase() === preset.toLowerCase();
            return (
              <button
                key={preset}
                type="button"
                onClick={() => setSubject(preset)}
                className={cn(
                  'rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors',
                  active
                    ? 'bg-[#05080F] text-white border-[#05080F]'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-[#1D4ED8] hover:text-[#1D4ED8]'
                )}
              >
                {preset}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="contact-name">Full Name</Label>
          <Input
            id="contact-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ananya Sharma"
            className="bg-white"
            required
          />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="contact-email">Email Address</Label>
            <span className="text-[10px] text-emerald-700 font-semibold flex items-center gap-0.5">
              <ShieldCheck className="h-3 w-3" />
              <span>Verified</span>
            </span>
          </div>
          <Input
            id="contact-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ananya@example.com"
            className="bg-white"
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="contact-subject">Subject</Label>
        <Input
          id="contact-subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Editorial inquiry, partnership, or technical correction"
          className="bg-white"
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="contact-message">Message</Label>
        <Textarea
          id="contact-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Provide context, relevant links, or technical specifications..."
          rows={5}
          className="bg-white"
          required
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-2 border-t border-slate-200/80">
        <span>
          Target Inbox: <strong className="font-mono text-[#0B1528]">info@eihouseindia.in</strong>
        </span>
        <span className="font-medium text-emerald-700">
          Typical Response: Within 24 business hours
        </span>
      </div>

      <Button
        type="submit"
        disabled={sending}
        className="bg-[#05080F] hover:bg-[#1D4ED8] text-white font-semibold ei-btn-glow"
      >
        <Send className="h-4 w-4 mr-1.5 text-[#F59E0B]" />
        <span>{sending ? 'Sending...' : 'Send Message'}</span>
      </Button>
    </form>
  );
}

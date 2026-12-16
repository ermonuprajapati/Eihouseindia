'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Lock, ArrowRight, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { captureReturnUrl, useAuth } from '@/modules/auth/auth-context';
import { buildAuthHref } from '@/lib/redirect';
import { contactSchema } from '@/lib/validation';
import { getAuthenticatedJsonHeaders } from '@/lib/client-auth';
import { submitContactInquiry } from '@/modules/posts/post-service';

export function ContactForm() {
  const { firebaseUser, profile, loading: authLoading } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [returnUrl, setReturnUrl] = useState('/contact');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const fullPath = `${window.location.pathname}${window.location.search}`;
      setReturnUrl(fullPath);

      const params = new URLSearchParams(window.location.search);
      const sub = params.get('subject');
      if (sub) {
        setSubject(sub);
      }
    }
  }, []);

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

    const parsed = contactSchema.safeParse({ name, email, subject, message });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || 'Please check the form fields.');
      return;
    }

    setSending(true);
    try {
      await submitContactInquiry(parsed.data);

      // Non-blocking email dispatch to Founder & Administrator desk
      const authHeaders = await getAuthenticatedJsonHeaders();
      fetch('/api/notifications/email', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          event: 'ADMIN_CONTACT_INQUIRY',
          recipientName: 'Monu Prajapati',
          senderName: parsed.data.name,
          senderEmail: parsed.data.email,
          subject: parsed.data.subject,
          message: parsed.data.message,
        }),
      }).catch((err) => console.warn('Inquiry notification email dispatch:', err));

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
      <div className="rounded-xl border border-slate-200 bg-white p-8 space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#0B1528]">Inquiry Delivered</h2>
            <p className="text-xs text-emerald-700 font-mono font-semibold">Official Target Inbox: info@eihouseindia.in</p>
          </div>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">
          Thank you, <strong>{name || 'Engineer'}</strong>. Your inquiry has been routed to <strong>info@eihouseindia.in</strong>. A verified response from our central engineering and technical team will be delivered to <strong>{email}</strong> within 24 business hours.
        </p>
        <Button type="button" variant="outline" size="sm" onClick={() => setSent(false)}>
          Send Another Inquiry
        </Button>
      </div>
    );
  }

  if (authLoading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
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
      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#172D4D]/10 text-[#172D4D] shrink-0">
            <Lock className="h-6 w-6 text-[#172D4D]" />
          </div>
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Verified Inquiry &amp; Technical Desk</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B1528]">
              Sign In to Submit an Inquiry
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              To protect our engineering desks from spam, maintain guaranteed response SLAs, and securely manage project schematics, course syllabus, and lab partnership proposals, please sign in with your verified EI House account.
            </p>
          </div>
        </div>

        <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-4 space-y-2 text-xs text-slate-600">
          <p className="font-semibold text-slate-800">Official Inquiry Destination &amp; SLA:</p>
          <ul className="list-disc list-inside space-y-1">
            <li>Your request is dispatched directly to our official inbox: <strong className="text-[#172D4D]">info@eihouseindia.in</strong>.</li>
            <li>Guaranteed technical review and response within 24 business hours.</li>
            <li>Custom quotes, component datasheets, and project reports will be securely linked to your account.</li>
          </ul>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
          <Button asChild size="default" className="w-full sm:w-auto bg-[#172D4D] hover:bg-[#0B1528] text-white">
            <Link
              href={buildAuthHref('/auth/login', returnUrl)}
              onClick={() => captureReturnUrl(returnUrl)}
            >
              <span>Sign In to Continue</span>
              <ArrowRight className="h-4 w-4 ml-1.5" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="default" className="w-full sm:w-auto">
            <Link
              href={buildAuthHref('/auth/register', returnUrl)}
              onClick={() => captureReturnUrl(returnUrl)}
            >
              <span>Create Free Account</span>
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="contact-name">Full Name</Label>
          <Input
            id="contact-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ananya Sharma"
            required
          />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="contact-email">Email Address</Label>
            <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-0.5">
              <ShieldCheck className="h-3 w-3" />
              <span>Verified Account</span>
            </span>
          </div>
          <Input
            id="contact-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ananya@example.com"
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
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="contact-message">Message</Label>
        <Textarea
          id="contact-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Provide context, relevant links, or technical details..."
          rows={5}
          required
        />
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500 pt-1 pb-1 border-t border-slate-100">
        <span>Target Inbox: <strong className="text-[#172D4D]">info@eihouseindia.in</strong></span>
        <span>Guaranteed SLA: <strong className="text-emerald-700">&lt; 24h Response</strong></span>
      </div>

      <Button type="submit" variant="primary" disabled={sending}>
        {sending ? 'Sending...' : 'Send Message'}
      </Button>
    </form>
  );
}

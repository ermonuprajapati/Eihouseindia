'use client';

import React, { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function NewsletterForm({ source = 'homepage' }: { source?: string }) {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 160) {
      toast.error('Please enter a valid email address');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, source }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        throw new Error(data?.error || 'Could not complete subscription right now.');
      }
      setSubscribed(true);
      setEmail('');
      toast.success('Subscribed to the EIHOUSE INDIA technical briefing.');
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Could not complete subscription right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (subscribed) {
    return (
      <div className="rounded-md border border-slate-700 bg-slate-900/60 px-4 py-3 text-sm text-slate-200">
        Subscription confirmed. You will receive curated electronics, semiconductor, and AI briefings.
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 w-full max-w-md">
      <Input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="engineer@company.com"
        aria-label="Email address for newsletter"
        required
        className="h-11 bg-white text-[#0B1528] border-slate-300"
      />
      <Button type="submit" variant="primary" size="lg" disabled={submitting}>
        {submitting ? 'Subscribing...' : 'Subscribe'}
      </Button>
    </form>
  );
}

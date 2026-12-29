import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminDb } from '@/config/firebase-admin';
import { requireEditorOrAdmin } from '@/lib/access-control';
import { safeApiError } from '@/lib/api-error';
import { escapeHtml, sanitizeHeaderValue } from '@/lib/email-guard';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import type { AdminEmailMessage } from '@/types';

const simulateMailSchema = z.object({
  senderName: z.string().trim().max(120).optional(),
  senderEmail: z.string().trim().max(180).optional(),
  subject: z.string().trim().max(300).optional(),
  message: z.string().max(20_000).optional(),
});

function stripUndefined(obj: Record<string, unknown>): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val !== undefined) {
      clean[key] = val;
    }
  }
  return clean;
}

export async function POST(request: Request) {
  const authResult = await requireEditorOrAdmin(request);
  if (!authResult.success) {
    return authResult.response;
  }

  const rate = await checkDistributedRateLimit(
    `admin-mail-simulate:${authResult.actor.uid}`,
    20,
    10 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many simulation requests. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }

  try {
    const rawBody = await request.json().catch(() => ({}));
    const parsed = simulateMailSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid simulation payload.' },
        { status: 400 }
      );
    }

    const rawSenderName = parsed.data.senderName || 'Dr. Vikram Malhotra';
    const rawSenderEmail = parsed.data.senderEmail || 'v.malhotra@iitd.ac.in';
    const rawSubject =
      parsed.data.subject || 'Inquiry: Collaboration on Hardware Engineering Lab & RTOS Research';
    const senderName = sanitizeHeaderValue(rawSenderName).slice(0, 120) || 'Dr. Vikram Malhotra';
    const senderEmail = sanitizeHeaderValue(rawSenderEmail).slice(0, 180) || 'v.malhotra@iitd.ac.in';
    const subject = rawSubject.replace(/[\r\n]+/g, ' ').trim().slice(0, 300);
    const safeSenderName = escapeHtml(senderName);
    const safeSubject = escapeHtml(subject);
    const message =
      parsed.data.message?.trim() ||
      `Dear EI HOUSE Editorial Team,

I recently explored your Virtual Engineering Lab and Component Taxonomy for STM32 and Power Electronics. The depth of the simulation and technical accuracy is outstanding.

Our research group at IIT Delhi is keen to collaborate on creating practical educational modules for Indian engineering students. Could you please let us know the best time for a brief discussion?

Warm regards,
${senderName}
Department of Electrical Engineering
IIT Delhi`;

    const emailId = `sim_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const newRecord: AdminEmailMessage = {
      id: emailId,
      folder: 'inbox',
      from: `${senderName} <${senderEmail}>`,
      to: 'EIHOUSE INDIA <info@eihouseindia.in>',
      subject,
      bodyText: message,
      bodyHtml: `<div style="font-family: sans-serif; line-height: 1.6; color: #1e293b;">
        <p><strong>Subject:</strong> ${safeSubject}</p>
        <p>Dear EI HOUSE Editorial Team,</p>
        <p>I recently explored your <strong>Virtual Engineering Lab</strong> and Component Taxonomy for STM32 and Power Electronics. The depth of the simulation and technical accuracy is outstanding.</p>
        <p>Our research group at IIT Delhi is keen to collaborate on creating practical educational modules for Indian engineering students. Could you please let us know the best time for a brief discussion?</p>
        <p style="margin-top: 24px;">Warm regards,<br/><strong>${safeSenderName}</strong><br/>Department of Electrical Engineering<br/>IIT Delhi</p>
      </div>`,
      status: 'unread',
      isStarred: false,
      createdAt: new Date().toISOString(),
      source: 'simulation',
      tags: ['Test Inbound', 'Collaboration'],
    };

    const docData = stripUndefined(newRecord as unknown as Record<string, unknown>);

    const adminDb = getAdminDb();
    if (!adminDb) {
      return NextResponse.json(
        { error: 'Service Unavailable: Admin database is not configured.' },
        { status: 503 }
      );
    }
    await adminDb.collection('adminEmails').doc(emailId).set(docData);

    return NextResponse.json({
      success: true,
      message: 'Simulated inbound email created in inbox',
      email: newRecord,
    });
  } catch (error) {
    return safeApiError(error, 'Failed to create simulated email.', 'admin/mail/simulate', 500);
  }
}

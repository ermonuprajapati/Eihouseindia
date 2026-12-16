import { NextResponse } from 'next/server';
import { getAdminDb } from '@/config/firebase-admin';
import { db } from '@/config/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { requireEditorOrAdmin } from '@/lib/access-control';
import { escapeHtml, sanitizeHeaderValue } from '@/lib/email-guard';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import type { AdminEmailMessage } from '@/types';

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
    const body = await request.json().catch(() => ({}));
    const rawSenderName = String(body.senderName || 'Dr. Vikram Malhotra');
    const rawSenderEmail = String(body.senderEmail || 'v.malhotra@iitd.ac.in');
    const rawSubject = String(
      body.subject || 'Inquiry: Collaboration on Hardware Engineering Lab & RTOS Research'
    );
    const senderName = sanitizeHeaderValue(rawSenderName).slice(0, 120) || 'Dr. Vikram Malhotra';
    const senderEmail = sanitizeHeaderValue(rawSenderEmail).slice(0, 180) || 'v.malhotra@iitd.ac.in';
    const subject = rawSubject.replace(/[\r\n]+/g, ' ').trim().slice(0, 300);
    const safeSenderName = escapeHtml(senderName);
    const safeSubject = escapeHtml(subject);
    const message =
      body.message ||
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
    if (adminDb) {
      await adminDb.collection('adminEmails').doc(emailId).set(docData);
    } else {
      await setDoc(doc(db, 'adminEmails', emailId), docData);
    }

    return NextResponse.json({
      success: true,
      message: 'Simulated inbound email created in inbox',
      email: newRecord,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Simulation failed' },
      { status: 500 }
    );
  }
}

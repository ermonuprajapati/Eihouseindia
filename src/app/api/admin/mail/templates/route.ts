import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminDb } from '@/config/firebase-admin';
import { requireEditorOrAdmin } from '@/lib/access-control';
import { sanitizeEmailHtml } from '@/lib/html-sanitizer';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import type { MailTemplate, SenderAccountType } from '@/modules/admin/mail-service';

const templateUpsertSchema = z.object({
  id: z.string().trim().max(128).regex(/^[a-zA-Z0-9_-]+$/).optional(),
  title: z.string().trim().min(1, 'Template title is required.').max(120),
  subject: z.string().trim().max(240).optional().default(''),
  bodyText: z.string().trim().min(1, 'Template message body is required.').max(20000),
  bodyHtml: z.string().max(50000).optional(),
  category: z.string().trim().max(60).optional().default('Custom'),
  defaultAccount: z.enum(['info', 'admin', 'founder']).optional().default('info'),
});

const SETTINGS_COLLECTION = 'settings';
const TEMPLATES_DOC_ID = 'adminMailTemplates';

interface StoredTemplateRecord extends MailTemplate {
  isCustom: true;
  createdAt: string;
  updatedAt: string;
}

function sanitizeTemplatesList(raw: unknown): StoredTemplateRecord[] {
  if (!Array.isArray(raw)) return [];
  const validAccounts: SenderAccountType[] = ['info', 'admin', 'founder'];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => {
      const account = validAccounts.includes(item.defaultAccount as SenderAccountType)
        ? (item.defaultAccount as SenderAccountType)
        : 'info';
      const bodyText = String(item.bodyText || '');
      const rawHtml = String(item.bodyHtml || '') || `<p>${bodyText.replace(/\n/g, '<br/>')}</p>`;
      const bodyHtml = sanitizeEmailHtml(rawHtml);
      return {
        id: String(item.id || `custom_${Date.now()}`),
        title: String(item.title || 'Untitled Template').trim(),
        category: String(item.category || 'Custom').trim() || 'Custom',
        subject: String(item.subject || ''),
        bodyText,
        bodyHtml,
        defaultAccount: account,
        isCustom: true as const,
        createdAt: String(item.createdAt || new Date().toISOString()),
        updatedAt: String(item.updatedAt || new Date().toISOString()),
      };
    })
    .filter((t) => Boolean(t.id && t.title));
}

async function readTemplatesDoc(): Promise<StoredTemplateRecord[]> {
  const adminDb = getAdminDb();
  if (!adminDb) {
    throw new Error('Service Unavailable: Admin database is not configured.');
  }
  const snap = await adminDb.collection(SETTINGS_COLLECTION).doc(TEMPLATES_DOC_ID).get();
  if (!snap.exists) return [];
  return sanitizeTemplatesList(snap.data()?.templates);
}

async function writeTemplatesDoc(templates: StoredTemplateRecord[]): Promise<void> {
  const payload = {
    templates,
    updatedAt: new Date().toISOString(),
  };
  const adminDb = getAdminDb();
  if (!adminDb) {
    throw new Error('Service Unavailable: Admin database is not configured.');
  }
  await adminDb.collection(SETTINGS_COLLECTION).doc(TEMPLATES_DOC_ID).set(payload, { merge: true });
}

export async function GET(request: Request) {
  const authResult = await requireEditorOrAdmin(request);
  if (!authResult.success) {
    return authResult.response;
  }
  const rate = await checkDistributedRateLimit(
    `admin-mail-templates-get:${authResult.actor.uid}`,
    60,
    10 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { success: false, templates: [], error: 'Too many requests. Please wait shortly.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }
  if (!getAdminDb()) {
    return NextResponse.json(
      { success: false, templates: [], error: 'Service temporarily unavailable' },
      { status: 503 }
    );
  }
  try {
    const templates = await readTemplatesDoc();
    return NextResponse.json({ success: true, templates });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        templates: [],
        error: error instanceof Error ? error.message : 'Failed to load custom templates',
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const authResult = await requireEditorOrAdmin(request);
  if (!authResult.success) {
    return authResult.response;
  }
  const rate = await checkDistributedRateLimit(
    `admin-mail-templates:${authResult.actor.uid}`,
    40,
    10 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { success: false, error: 'Too many template updates. Please wait shortly.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }
  if (!getAdminDb()) {
    return NextResponse.json(
      { success: false, error: 'Service temporarily unavailable' },
      { status: 503 }
    );
  }
  try {
    const rawBody = await request.json().catch(() => null);
    const parsed = templateUpsertSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Invalid template payload.' },
        { status: 400 }
      );
    }

    const { title, subject, bodyText, defaultAccount } = parsed.data;
    const category = parsed.data.category || 'Custom';
    const rawHtmlInput = parsed.data.bodyHtml?.trim() || '';

    const now = new Date().toISOString();
    const existing = await readTemplatesDoc();
    const requestedId = parsed.data.id || '';
    const existingIndex = requestedId ? existing.findIndex((t) => t.id === requestedId) : -1;

    const templateRecord: StoredTemplateRecord = {
      id: existingIndex >= 0 ? existing[existingIndex].id : `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title,
      category,
      subject,
      bodyText,
      bodyHtml: sanitizeEmailHtml(rawHtmlInput || `<p>${bodyText.replace(/\n/g, '<br/>')}</p>`),
      defaultAccount,
      isCustom: true,
      createdAt: existingIndex >= 0 ? existing[existingIndex].createdAt : now,
      updatedAt: now,
    };

    const updated =
      existingIndex >= 0
        ? existing.map((t, idx) => (idx === existingIndex ? templateRecord : t))
        : [templateRecord, ...existing];

    await writeTemplatesDoc(updated);

    return NextResponse.json({
      success: true,
      template: templateRecord,
      templates: updated,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to save custom template',
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const authResult = await requireEditorOrAdmin(request);
  if (!authResult.success) {
    return authResult.response;
  }
  const rate = await checkDistributedRateLimit(
    `admin-mail-templates-del:${authResult.actor.uid}`,
    40,
    10 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { success: false, error: 'Too many template delete requests. Please wait shortly.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }
  if (!getAdminDb()) {
    return NextResponse.json(
      { success: false, error: 'Service temporarily unavailable' },
      { status: 503 }
    );
  }
  try {
    const { searchParams } = new URL(request.url);
    let id = (searchParams.get('id') || '').trim();
    if (!id) {
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      id = typeof body.id === 'string' ? body.id.trim() : '';
    }
    if (!id || !/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
      return NextResponse.json({ success: false, error: 'Valid template id is required' }, { status: 400 });
    }

    const existing = await readTemplatesDoc();
    const updated = existing.filter((t) => t.id !== id);
    await writeTemplatesDoc(updated);

    return NextResponse.json({ success: true, id, templates: updated });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete custom template',
      },
      { status: 500 }
    );
  }
}

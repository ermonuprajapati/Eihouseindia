import { NextResponse } from 'next/server';
import { getAdminDb } from '@/config/firebase-admin';
import { db } from '@/config/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { requireEditorOrAdmin } from '@/lib/access-control';
import { sanitizeEmailHtml } from '@/lib/html-sanitizer';
import type { MailTemplate, SenderAccountType } from '@/modules/admin/mail-service';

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
  if (adminDb) {
    const snap = await adminDb.collection(SETTINGS_COLLECTION).doc(TEMPLATES_DOC_ID).get();
    if (!snap.exists) return [];
    return sanitizeTemplatesList(snap.data()?.templates);
  }
  const snap = await getDoc(doc(db, SETTINGS_COLLECTION, TEMPLATES_DOC_ID));
  if (!snap.exists()) return [];
  return sanitizeTemplatesList(snap.data()?.templates);
}

async function writeTemplatesDoc(templates: StoredTemplateRecord[]): Promise<void> {
  const payload = {
    templates,
    updatedAt: new Date().toISOString(),
  };
  const adminDb = getAdminDb();
  if (adminDb) {
    await adminDb.collection(SETTINGS_COLLECTION).doc(TEMPLATES_DOC_ID).set(payload, { merge: true });
    return;
  }
  await setDoc(doc(db, SETTINGS_COLLECTION, TEMPLATES_DOC_ID), payload, { merge: true });
}

export async function GET(request: Request) {
  const authResult = await requireEditorOrAdmin(request);
  if (!authResult.success) {
    return authResult.response;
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
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const title = String(body.title || '').trim();
    const subject = String(body.subject || '').trim();
    const bodyText = String(body.bodyText || '').trim();
    const category = String(body.category || 'Custom').trim() || 'Custom';
    const rawAccount = String(body.defaultAccount || 'info') as SenderAccountType;
    const defaultAccount: SenderAccountType =
      rawAccount === 'admin' || rawAccount === 'founder' ? rawAccount : 'info';

    if (!title || !bodyText) {
      return NextResponse.json(
        { success: false, error: 'Template title and message body are required.' },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const existing = await readTemplatesDoc();
    const requestedId = body.id ? String(body.id).trim() : '';
    const existingIndex = requestedId ? existing.findIndex((t) => t.id === requestedId) : -1;

    const templateRecord: StoredTemplateRecord = {
      id: existingIndex >= 0 ? existing[existingIndex].id : `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title,
      category,
      subject,
      bodyText,
      bodyHtml: sanitizeEmailHtml(String(body.bodyHtml || '') || `<p>${bodyText.replace(/\n/g, '<br/>')}</p>`),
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
  try {
    const { searchParams } = new URL(request.url);
    let id = searchParams.get('id') || '';
    if (!id) {
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      id = String(body.id || '');
    }
    if (!id) {
      return NextResponse.json({ success: false, error: 'Template id is required' }, { status: 400 });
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

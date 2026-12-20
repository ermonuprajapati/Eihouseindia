import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminDb } from '@/config/firebase-admin';
import { requireEditorOrAdmin } from '@/lib/access-control';
import { checkDistributedRateLimit } from '@/lib/rate-limit';

const patchMailSchema = z.object({
  status: z.enum(['read', 'unread']).optional(),
  isStarred: z.boolean().optional(),
  folder: z.enum(['inbox', 'sent', 'trash']).optional(),
  tags: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireEditorOrAdmin(request);
  if (!authResult.success) {
    return authResult.response;
  }
  const rate = await checkDistributedRateLimit(
    `admin-mail-patch:${authResult.actor.uid}`,
    60,
    10 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many email update requests. Please wait shortly.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }
  try {
    const { id } = await params;
    if (!id || !/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
      return NextResponse.json({ error: 'Invalid email ID' }, { status: 400 });
    }
    const rawUpdates = await request.json().catch(() => null);
    const parsed = patchMailSchema.safeParse(rawUpdates);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid email update payload' },
        { status: 400 }
      );
    }

    const sanitized: Record<string, unknown> = {};
    if (parsed.data.status !== undefined) sanitized.status = parsed.data.status;
    if (parsed.data.isStarred !== undefined) sanitized.isStarred = parsed.data.isStarred;
    if (parsed.data.folder !== undefined) sanitized.folder = parsed.data.folder;
    if (parsed.data.tags !== undefined) sanitized.tags = parsed.data.tags;

    sanitized.updatedAt = new Date().toISOString();

    const adminDb = getAdminDb();
    if (!adminDb) {
      return NextResponse.json(
        { error: 'Service Unavailable: Admin database is not configured.' },
        { status: 503 }
      );
    }
    await adminDb.collection('adminEmails').doc(id).update(sanitized);

    return NextResponse.json({ success: true, id, updates: sanitized });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to update email record' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireEditorOrAdmin(request);
  if (!authResult.success) {
    return authResult.response;
  }
  const rate = await checkDistributedRateLimit(
    `admin-mail-del:${authResult.actor.uid}`,
    60,
    10 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many email delete requests. Please wait shortly.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }
  try {
    const { id } = await params;
    if (!id || !/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
      return NextResponse.json({ error: 'Invalid email ID' }, { status: 400 });
    }
    const adminDb = getAdminDb();
    if (!adminDb) {
      return NextResponse.json(
        { error: 'Service Unavailable: Admin database is not configured.' },
        { status: 503 }
      );
    }
    await adminDb.collection('adminEmails').doc(id).delete();
    return NextResponse.json({ success: true, id });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to delete email record' },
      { status: 500 }
    );
  }
}

import { NextResponse } from 'next/server';
import { getAdminDb } from '@/config/firebase-admin';
import { db } from '@/config/firebase';
import { doc, deleteDoc } from 'firebase/firestore';
import { requireEditorOrAdmin } from '@/lib/access-control';
import { checkDistributedRateLimit } from '@/lib/rate-limit';

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireEditorOrAdmin(request);
  if (!authResult.success) {
    return authResult.response;
  }

  const rate = await checkDistributedRateLimit(
    `admin-feedback-del:${authResult.actor.uid}`,
    40,
    10 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many feedback delete requests. Please wait shortly.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }

  try {
    const { id } = await params;
    if (!id || !/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
      return NextResponse.json({ error: 'Invalid or missing feedback ID' }, { status: 400 });
    }

    const adminDb = getAdminDb();
    if (adminDb) {
      await adminDb.collection('userFeedbacks').doc(id).delete();
    } else {
      await deleteDoc(doc(db, 'userFeedbacks', id));
    }

    return NextResponse.json({
      success: true,
      message: 'Feedback entry deleted successfully',
      id,
    });
  } catch (error) {
    console.error('[API Admin Feedback] DELETE error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to delete feedback entry' },
      { status: 500 }
    );
  }
}

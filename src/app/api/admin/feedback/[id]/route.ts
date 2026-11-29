import { NextResponse } from 'next/server';
import { getAdminDb } from '@/config/firebase-admin';
import { db } from '@/config/firebase';
import { doc, deleteDoc } from 'firebase/firestore';
import { requireEditorOrAdmin } from '@/lib/access-control';

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireEditorOrAdmin(request);
  if (!authResult.success) {
    return authResult.response;
  }

  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: 'Missing feedback ID' }, { status: 400 });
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

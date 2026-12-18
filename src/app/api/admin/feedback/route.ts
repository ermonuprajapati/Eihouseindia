import { NextResponse } from 'next/server';
import { getAdminDb } from '@/config/firebase-admin';
import { db } from '@/config/firebase';
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { requireEditorOrAdmin } from '@/lib/access-control';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import type { UserFeedbackItem } from '@/types';

export async function GET(request: Request) {
  const authResult = await requireEditorOrAdmin(request);
  if (!authResult.success) {
    return authResult.response;
  }

  const rate = await checkDistributedRateLimit(
    `admin-feedback-get:${authResult.actor.uid}`,
    60,
    10 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many feedback requests. Please wait shortly.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const parsedLimit = parseInt(searchParams.get('limit') || '100', 10);
    const limitCount = Math.min(Math.max(1, Number.isFinite(parsedLimit) ? parsedLimit : 100), 300);

    const feedbacks: UserFeedbackItem[] = [];
    const adminDb = getAdminDb();

    if (adminDb) {
      let q = adminDb.collection('userFeedbacks').orderBy('createdAt', 'desc').limit(limitCount);
      if (category && category !== 'ALL') {
        q = adminDb.collection('userFeedbacks').where('category', '==', category).orderBy('createdAt', 'desc').limit(limitCount);
      }
      const snapshot = await q.get();
      snapshot.forEach((doc) => {
        feedbacks.push({ id: doc.id, ...doc.data() } as UserFeedbackItem);
      });
    } else {
      const snap = await getDocs(
        query(collection(db, 'userFeedbacks'), orderBy('createdAt', 'desc'), limit(limitCount))
      );
      snap.forEach((doc) => {
        const item = { id: doc.id, ...doc.data() } as UserFeedbackItem;
        if (!category || category === 'ALL' || item.category === category) {
          feedbacks.push(item);
        }
      });
    }

    return NextResponse.json({
      success: true,
      feedbacks,
      total: feedbacks.length,
    });
  } catch (error) {
    console.error('[API Admin Feedback] GET error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to retrieve feedback entries' },
      { status: 500 }
    );
  }
}

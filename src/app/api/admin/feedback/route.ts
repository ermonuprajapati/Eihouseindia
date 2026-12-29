import { NextResponse } from 'next/server';
import { getAdminDb } from '@/config/firebase-admin';
import { requireEditorOrAdmin } from '@/lib/access-control';
import { safeApiError } from '@/lib/api-error';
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
    const rawCategory = searchParams.get('category')?.trim() || '';
    const category = rawCategory && /^[A-Z0-9_]{1,40}$/.test(rawCategory) ? rawCategory : '';
    const parsedLimit = parseInt(searchParams.get('limit') || '100', 10);
    const limitCount = Math.min(Math.max(1, Number.isFinite(parsedLimit) ? parsedLimit : 100), 300);

    const feedbacks: UserFeedbackItem[] = [];
    const adminDb = getAdminDb();

    if (!adminDb) {
      return NextResponse.json(
        { error: 'Service Unavailable: Admin database is not configured.' },
        { status: 503 }
      );
    }

    let q = adminDb.collection('userFeedbacks').orderBy('createdAt', 'desc').limit(limitCount);
    if (category && category !== 'ALL') {
      q = adminDb.collection('userFeedbacks').where('category', '==', category).orderBy('createdAt', 'desc').limit(limitCount);
    }
    const snapshot = await q.get();
    snapshot.forEach((doc) => {
      feedbacks.push({ id: doc.id, ...doc.data() } as UserFeedbackItem);
    });

    return NextResponse.json({
      success: true,
      feedbacks,
      total: feedbacks.length,
    });
  } catch (error) {
    return safeApiError(error, 'Failed to retrieve feedback entries.', 'admin/feedback/get', 500);
  }
}

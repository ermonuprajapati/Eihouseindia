import { NextResponse } from 'next/server';
import { getAdminDb } from '@/config/firebase-admin';
import { requireAuth } from '@/lib/access-control';
import { safeApiError } from '@/lib/api-error';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import type { NotificationItem, Post, PostStatus } from '@/types';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow',
};

function toIso(value: unknown): string {
  if (!value) return new Date().toISOString();
  if (typeof value === 'string') return value;
  if (typeof (value as { toDate?: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

function toIsoOrNull(value: unknown): string | null {
  if (!value) return null;
  return toIso(value);
}

function mapDocToPost(id: string, data: Record<string, unknown>): Post {
  return {
    id,
    authorId: String(data.authorId || ''),
    authorName: String(data.authorName || 'Contributor'),
    authorUsername: String(data.authorUsername || 'contributor'),
    authorAvatar: String(data.authorAvatar || ''),
    title: String(data.title || ''),
    slug: String(data.slug || ''),
    excerpt: String(data.excerpt || ''),
    content: (data.content as Post['content']) || { type: 'doc', content: [] },
    coverImage: String(data.coverImage || ''),
    categoryId: String(data.categoryId || ''),
    categoryName: String(data.categoryName || ''),
    categorySlug: String(data.categorySlug || ''),
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    status: (data.status as PostStatus) || 'DRAFT',
    metaTitle: String(data.metaTitle || ''),
    metaDescription: String(data.metaDescription || ''),
    canonicalUrl: String(data.canonicalUrl || ''),
    locale: String(data.locale || 'en'),
    readingTime: typeof data.readingTime === 'number' ? data.readingTime : 1,
    wordCount: typeof data.wordCount === 'number' ? data.wordCount : 0,
    featured: Boolean(data.featured),
    viewCount: typeof data.viewCount === 'number' ? data.viewCount : 0,
    reviewerId: data.reviewerId ? String(data.reviewerId) : null,
    rejectionReason: data.rejectionReason ? String(data.rejectionReason) : null,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt || data.createdAt),
    submittedAt: toIsoOrNull(data.submittedAt),
    publishedAt: toIsoOrNull(data.publishedAt),
  };
}

export async function GET(request: Request) {
  const authResult = await requireAuth(request);
  if (!authResult.success) {
    return authResult.response;
  }

  const rate = await checkDistributedRateLimit(
    `author-workspace:${authResult.actor.uid}`,
    60,
    10 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many workspace requests. Please wait shortly.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }

  const adminDb = getAdminDb();
  if (!adminDb) {
    return NextResponse.json(
      { error: 'Firebase Admin SDK is not configured on the server.' },
      { status: 503 }
    );
  }

  try {
    const { actor } = authResult;
    const email = actor.email;

    const allowlistEmails = (process.env.AUTHOR_WORKSPACE_ALLOWLIST_EMAILS || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const allowlistUids = (process.env.AUTHOR_WORKSPACE_ALLOWLIST_UIDS || '')
      .split(',')
      .map((s) => s.trim())
      .filter((id) => /^[a-zA-Z0-9_-]{1,128}$/.test(id));

    const isAllowlisted =
      actor.emailVerified === true &&
      allowlistEmails.length > 0 &&
      allowlistEmails.includes(email);

    const authorIds = isAllowlisted
      ? Array.from(new Set([...allowlistUids, actor.uid]))
      : [actor.uid];

    // Fetch posts for target author UIDs
    const postMap = new Map<string, Post>();
    for (const uid of authorIds) {
      const snap = await adminDb.collection('posts').where('authorId', '==', uid).get();
      snap.forEach((d) => {
        postMap.set(d.id, mapDocToPost(d.id, d.data() as Record<string, unknown>));
      });
    }

    const posts = Array.from(postMap.values()).sort((a, b) => {
      const timeA = new Date(a.updatedAt || a.createdAt).getTime();
      const timeB = new Date(b.updatedAt || b.createdAt).getTime();
      return timeB - timeA;
    });

    // Fetch notifications for target author UIDs
    const notifMap = new Map<string, NotificationItem>();
    for (const uid of authorIds) {
      const snap = await adminDb.collection('notifications').where('userId', '==', uid).get();
      snap.forEach((d) => {
        const data = d.data();
        notifMap.set(d.id, {
          id: d.id,
          userId: String(data.userId || uid),
          title: String(data.title || ''),
          message: String(data.message || ''),
          type: (data.type as NotificationItem['type']) || 'SYSTEM',
          postId: data.postId ? String(data.postId) : undefined,
          read: Boolean(data.read),
          createdAt: toIso(data.createdAt),
        });
      });
    }

    const notifications = Array.from(notifMap.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return NextResponse.json(
      {
        ok: true,
        authorEmail: email,
        posts,
        notifications,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    return safeApiError(error, 'Failed to retrieve workspace data.', 'author/workspace', 500, {
      headers: NO_STORE_HEADERS,
    });
  }
}

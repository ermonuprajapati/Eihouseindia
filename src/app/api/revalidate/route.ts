import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireEditorOrAdmin } from '@/lib/access-control';
import { safeApiError } from '@/lib/api-error';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import { invalidateServerQueryCache } from '@/modules/posts/public-queries';

const ALLOWED_PATHS = new Set([
  '/',
  '/articles',
  '/blog',
  '/products',
  '/tools',
  '/library',
  '/datasheets',
  '/learn',
  '/community',
  '/webinar',
  '/services',
  '/projects',
  '/partnerships',
  '/about',
  '/components',
  '/engineering-lab',
]);

export async function POST(request: Request) {
  const authResult = await requireEditorOrAdmin(request);
  if (!authResult.success) {
    return authResult.response;
  }

  const rate = await checkDistributedRateLimit(
    `revalidate:${authResult.actor.uid}`,
    40,
    10 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { revalidated: false, error: 'Too many revalidation requests. Please wait shortly.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    invalidateServerQueryCache();
    revalidatePath('/');
    revalidatePath('/articles');
    revalidatePath('/engineering-lab');
    revalidatePath('/sitemap.xml');
    revalidatePath('/feed.xml');
    if (body?.path && typeof body.path === 'string' && ALLOWED_PATHS.has(body.path)) {
      revalidatePath(body.path);
    }
    if (body?.slug && typeof body.slug === 'string' && /^[a-zA-Z0-9_-]{1,180}$/.test(body.slug)) {
      revalidatePath(`/blog/${body.slug}`);
    }
    return NextResponse.json({ revalidated: true, timestamp: Date.now() });
  } catch (err) {
    return safeApiError(err, 'Revalidation failed.', 'revalidate', 500, {
      extra: { revalidated: false },
    });
  }
}

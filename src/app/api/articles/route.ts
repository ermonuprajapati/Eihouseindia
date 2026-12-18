import { NextResponse } from 'next/server';
import { getPublishedPostsFeed } from '@/modules/posts/public-queries';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawOffset = parseInt(searchParams.get('offset') || '0', 10);
    const rawLimit = parseInt(searchParams.get('limit') || '9', 10);
    const offset = Math.max(0, Number.isFinite(rawOffset) ? rawOffset : 0);
    const limit = Math.min(50, Math.max(1, Number.isFinite(rawLimit) ? rawLimit : 9));
    const categoryId = searchParams.get('categoryId') || undefined;

    const feed = await getPublishedPostsFeed({
      offset,
      limit,
      categoryId: categoryId && categoryId.trim() !== '' ? categoryId.trim() : undefined,
    });

    return NextResponse.json(feed, {
      headers: {
        'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=600',
      },
    });
  } catch (error) {
    console.error('Failed to get articles feed:', error);
    return NextResponse.json(
      { posts: [], hasMore: false, total: 0 },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import {
  getCatalogDatasheetPageAsync,
  getSingleCatalogDatasheetAsync,
} from '@/modules/datasheets/catalog-runtime';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawSingleId = searchParams.get('id')?.trim() || '';
  const singleId = rawSingleId.slice(0, 128);

  if (singleId) {
    const item = await getSingleCatalogDatasheetAsync(singleId);
    if (!item) {
      return NextResponse.json({ error: 'Component datasheet not found' }, { status: 404 });
    }
    return NextResponse.json(
      { item },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800',
        },
      }
    );
  }

  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
  const limit = Math.min(60, Math.max(1, parseInt(searchParams.get('limit') || '24', 10) || 24));

  const payload = await getCatalogDatasheetPageAsync({
    q: (searchParams.get('q') || '').slice(0, 120),
    cat25: (searchParams.get('cat25') || 'all').slice(0, 80),
    family: (searchParams.get('family') || 'all').slice(0, 80),
    subType: (searchParams.get('subType') || 'all').slice(0, 80),
    subSubType: (searchParams.get('subSubType') || 'all').slice(0, 80),
    page,
    limit,
  });

  return NextResponse.json(payload, {
    headers: {
      'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800',
    },
  });
}

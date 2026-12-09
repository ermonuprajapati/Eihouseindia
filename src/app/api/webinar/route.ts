import { NextResponse } from 'next/server';
import { normalizeWebinarConfig } from '@/modules/webinar/webinar-config';
import { getPublicWebinarConfig } from '@/modules/webinar/webinar-server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const rawConfig = await getPublicWebinarConfig();
  const config = normalizeWebinarConfig(rawConfig);

  return NextResponse.json(
    { config },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    }
  );
}

import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/access-control';

export async function GET(request: Request) {
  const authResult = await requireAuth(request);
  if (!authResult.success) {
    return authResult.response;
  }

  return NextResponse.json(
    {
      role: authResult.actor.role,
      isBootstrapAdmin: authResult.actor.isBootstrapAdmin,
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store, max-age=0',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    }
  );
}

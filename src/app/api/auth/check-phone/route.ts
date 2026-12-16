import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow',
};

/**
 * Retired legacy endpoint: phone uniqueness is enforced atomically inside
 * POST /api/auth/register-profile to prevent unauthenticated phone enumeration.
 */
export async function POST() {
  return NextResponse.json(
    {
      available: false,
      error: 'Phone availability probing is disabled. Duplicate numbers are checked atomically on registration.',
    },
    { status: 410, headers: NO_STORE_HEADERS }
  );
}

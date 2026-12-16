import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow',
};

/**
 * Retired legacy endpoint: mobile-to-email resolution now executes strictly server-side
 * inside POST /api/auth/login-identifier without ever returning email PII to callers.
 */
export async function POST() {
  return NextResponse.json(
    { error: 'This endpoint has been retired for security. Use unified sign-in.' },
    { status: 410, headers: NO_STORE_HEADERS }
  );
}

import { NextResponse, type NextRequest } from 'next/server';

function constantTimeMatch(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Edge-Level Security Headers applied to all matched routes
  const response = NextResponse.next();

  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  response.headers.set('X-DNS-Prefetch-Control', 'on');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set(
    'Content-Security-Policy',
    "frame-ancestors 'self'; object-src 'none'; base-uri 'self';"
  );
  if (request.nextUrl.protocol === 'https:' || process.env.NODE_ENV === 'production') {
    response.headers.set(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains; preload'
    );
  }

  const isCredentialPage =
    pathname === '/credentials' || pathname.startsWith('/credentials/');

  if (isCredentialPage) {
    response.headers.set('Referrer-Policy', 'no-referrer');
    response.headers.set(
      'Cache-Control',
      'private, no-store, no-cache, must-revalidate, max-age=0'
    );
  }

  // 1b. Enforce X-Robots-Tag noindex on private, auth, dashboard, admin, credential, private API, and search routes
  const isNoIndexNoFollow =
    pathname === '/auth' ||
    pathname.startsWith('/auth/') ||
    pathname === '/login' ||
    pathname === '/dashboard' ||
    pathname.startsWith('/dashboard/') ||
    pathname === '/admin' ||
    pathname.startsWith('/admin/') ||
    isCredentialPage ||
    ((pathname === '/api' || pathname.startsWith('/api/')) && !pathname.startsWith('/api/media/'));

  if (isNoIndexNoFollow) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  } else if (pathname === '/search' || pathname.startsWith('/search/')) {
    response.headers.set('X-Robots-Tag', 'noindex, follow');
  }

  // 2. Early Access Control Gate for Admin API Routes
  if (pathname.startsWith('/api/admin')) {
    const authHeader = request.headers.get('authorization') || '';
    const internalSecret = request.headers.get('x-internal-test-secret') || '';
    const expectedSecret = process.env.INTERNAL_TEST_SECRET?.trim() || '';

    const hasAuth =
      authHeader.startsWith('Bearer ') ||
      (expectedSecret.length >= 16 && constantTimeMatch(internalSecret, expectedSecret));

    if (!hasAuth) {
      return NextResponse.json(
        { error: 'Unauthorized: Admin authentication credentials required.' },
        { status: 401, headers: response.headers }
      );
    }
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, icon.png, apple-icon.png
     * - static assets (.svg, .png, .jpg, .jpeg, .gif, .webp, .avif, .webmanifest)
     */
    '/((?!_next/static|_next/image|favicon\\.ico|icon\\.png|apple-icon\\.png|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|webmanifest)$).*)',
  ],
};

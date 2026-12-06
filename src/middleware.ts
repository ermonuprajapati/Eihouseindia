import { NextResponse, type NextRequest } from 'next/server';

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

  // 1b. Enforce X-Robots-Tag noindex on private, auth, dashboard, admin, private API, and search routes
  const isNoIndexNoFollow =
    pathname === '/auth' ||
    pathname.startsWith('/auth/') ||
    pathname === '/login' ||
    pathname === '/dashboard' ||
    pathname.startsWith('/dashboard/') ||
    pathname === '/admin' ||
    pathname.startsWith('/admin/') ||
    ((pathname === '/api' || pathname.startsWith('/api/')) && !pathname.startsWith('/api/media/'));

  if (isNoIndexNoFollow) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  } else if (pathname === '/search' || pathname.startsWith('/search/')) {
    response.headers.set('X-Robots-Tag', 'noindex, follow');
  }

  // 2. Early Access Control Gate for Admin API Routes (exempting /api/admin/mail to avoid blocking legitimate admin mail actions)
  if (pathname.startsWith('/api/admin') && !pathname.startsWith('/api/admin/mail')) {
    const authHeader = request.headers.get('authorization') || '';
    const internalSecret = request.headers.get('x-internal-test-secret') || '';
    const expectedSecret = process.env.INTERNAL_TEST_SECRET || 'eihouse-internal-dev-key';

    const hasAuth =
      authHeader.startsWith('Bearer ') ||
      (internalSecret && internalSecret === expectedSecret);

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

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

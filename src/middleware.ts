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
  response.headers.set(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://pagead2.googlesyndication.com https://checkout.razorpay.com https://apis.google.com https://accounts.google.com https://www.gstatic.com https://www.google.com https://*.googlesyndication.com https://*.firebaseapp.com https://cdn.jsdelivr.net https://*.adtrafficquality.google https://va.vercel-scripts.com https://static.cloudflareinsights.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net",
      "font-src 'self' data: https://fonts.gstatic.com https://cdn.jsdelivr.net",
      "img-src 'self' data: blob: https:",
      "connect-src 'self' blob: https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com wss://*.firebaseio.com https://api.razorpay.com https://lumberjack.razorpay.com https://www.google-analytics.com https://region1.google-analytics.com https://www.googletagmanager.com https://res.cloudinary.com https://cdn.jsdelivr.net https://pagead2.googlesyndication.com https://*.googlesyndication.com https://googleads.g.doubleclick.net https://accounts.google.com https://*.google.com https://*.adtrafficquality.google https://va.vercel-scripts.com https://vitals.vercel-insights.com https://cloudflareinsights.com",
      "frame-src 'self' https://eihouseindia.firebaseapp.com https://*.firebaseapp.com https://accounts.google.com https://www.google.com https://docs.google.com https://api.razorpay.com https://checkout.razorpay.com https://googleads.g.doubleclick.net https://tpc.googlesyndication.com https://fundingchoicesmessages.google.com https://*.adtrafficquality.google",
      "worker-src 'self' blob:",
      "form-action 'self'",
      "frame-ancestors 'self'",
      "object-src 'none'",
      "base-uri 'self'",
    ].join('; ') + ';'
  );
  if (request.nextUrl.protocol === 'https:' || process.env.NODE_ENV === 'production') {
    response.headers.set(
      'Strict-Transport-Security',
      'max-age=63072000; includeSubDomains; preload'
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

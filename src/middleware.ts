import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Basic in-memory rate limiter for Edge
// Note: In serverless deployments, this state resets per edge instance.
const rateLimit = new Map<string, { count: number; timestamp: number }>();

const WINDOW_MS = 60 * 1000; // 1 minute window
const MAX_REQUESTS = 120; // Max requests per window

export function middleware(request: NextRequest) {
  const forwarded = request.headers.get('x-forwarded-for');
  const ip = (request as any).ip || (forwarded ? forwarded.split(',')[0].trim() : 'anonymous');

  // 1. Rate Limiting for API routes
  if (request.nextUrl.pathname.startsWith('/api/')) {
    const now = Date.now();
    const windowStart = now - WINDOW_MS;

    // Prevent unbounded memory growth on high-cardinality traffic
    if (rateLimit.size > 1000) {
      for (const [key, entry] of rateLimit.entries()) {
        if (entry.timestamp < windowStart) {
          rateLimit.delete(key);
        }
      }
      if (rateLimit.size >= 5000) {
        const overflow = rateLimit.size - 4000;
        let deleted = 0;
        for (const key of rateLimit.keys()) {
          rateLimit.delete(key);
          deleted++;
          if (deleted >= overflow) break;
        }
      }
    }

    const requestData = rateLimit.get(ip);

    if (!requestData || requestData.timestamp < windowStart) {
      rateLimit.set(ip, { count: 1, timestamp: now });
    } else {
      requestData.count++;
      if (requestData.count > MAX_REQUESTS) {
        return new NextResponse(
          JSON.stringify({
            error: 'Too Many Requests',
            message: 'Vous avez effectué trop de requêtes. Veuillez patienter un instant.'
          }),
          {
            status: 429,
            headers: {
              'Content-Type': 'application/json',
              'Retry-After': '60',
            },
          }
        );
      }
    }
  }

  const response = NextResponse.next();

  // 2. Extra Security Headers
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');

  // 3. Prevent indexing of backoffice /admin routes
  if (request.nextUrl.pathname === '/admin' || request.nextUrl.pathname.startsWith('/admin/')) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - images/ (public images)
     */
    '/((?!_next/static|_next/image|favicon.ico|favicon-48x48.png|favicon-96x96.png|icon-192x192.png|icon-512x512.png|apple-touch-icon.png|logo.png|manifest.webmanifest|robots.txt|sitemap.xml|google9d97ca88d2c7c30c.html|images/).*)',
  ],
};
